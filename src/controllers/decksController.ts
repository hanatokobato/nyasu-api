import sharp from 'sharp';
import mongoose from 'mongoose';
import { NextFunction, Request, Response } from 'express';
import { Deck, DeckDoc } from '../models/deck';
import { Card } from '../models/card';
import { catchAsync } from '../utils/catchAsync';
import { uploadDeckPhoto } from '../utils/upload';
import { AppError } from '../utils/appError';
import { nameSearchFilter } from '../utils/nameSearch';
import {
  needsAudio,
  queueAudio,
  isQueued,
  audioReady,
} from '../audio/audioQueue';
import {
  needsPhoto,
  queuePhotos,
  isQueued as isPhotoQueued,
  queuedPhotos,
  decksNeedingPhoto,
  makePhotoNow,
  photoReady,
} from '../images/photoQueue';
import { QUOTA_USED_UP } from '../ai/client';

// Without them, neither press could make a picture.
const PHOTO_SETTINGS_MISSING = 'AI_IMAGE_* and AI_* settings must all be set.';

const DUPLICATE_KEY = 11000;

// Runs a deck's save. The name is a deck's only unique field, so a duplicate
// key means that another deck has the name.
const saveDeck = async <T>(save: PromiseLike<T>): Promise<T> => {
  try {
    return await save;
  } catch (err) {
    if ((err as { code?: number }).code !== DUPLICATE_KEY) throw err;
    throw new AppError('Đã có chủ đề tên này.', 409);
  }
};

const deckParams = (req: Request) => {
  const allowedFields = ['name', 'description'];
  const permittedParams: { [key: string]: any } = {};
  Object.keys(req.body).forEach((el) => {
    if (allowedFields.includes(el)) permittedParams[el] = req.body[el];
  });
  if (req.file) {
    let filePath;
    if (process.env.NODE_ENV === 'development') {
      const splitedPath = req.file.path.split('/');
      splitedPath.shift();
      filePath = splitedPath.join('/');
    } else {
      filePath = req.file.path;
    }

    permittedParams['photo'] = filePath;
  }
  return permittedParams;
};

// Who made the deck's photo: the AI, or the admin, who uploaded it
// (SPEC-deck-image.md).
const photoSource = (deck: DeckDoc) => {
  if (!deck.photo) return null;
  return deck.photoSource === 'ai' ? 'ai' : 'upload';
};

// The deck-detail shape of the OpenAPI spec (swagger/v1 in nyasu). `pending`
// is read before the deck: the queue attaches a picture before the deck leaves
// it, so an answer can't say "not pending" and still lack the picture just
// attached. Read after the deck, it could, and the page would stop asking.
const deckDetail = (deck: DeckDoc, pending: boolean) => ({
  id: deck.id,
  name: deck.name,
  description: deck.description,
  photo_url: deck.photoUrl,
  photo_source: photoSource(deck),
  photo_pending: pending,
});

// After a save: a deck that needs a picture goes in the queue, and the answer
// doesn't wait for it. Gives whether the deck is queued now: the save's answer
// follows at once, so the saved deck and this agree.
const queueIfNeeded = (deck: DeckDoc) => {
  if (needsPhoto(deck)) queuePhotos([String(deck.id)]);
  return isPhotoQueued(String(deck.id));
};

// The deck's cards that need audio and aren't in the queue already
// (SPEC-word-audio.md), oldest first. Only their words and attachments are
// read.
const cardsNeedingAudio = async (deckId: string) => {
  const cards = await Card.find(
    { deck_id: deckId },
    { 'fields.word': 1, attachments: 1 }
  ).sort({ _id: 1 });
  return cards.filter((card) => needsAudio(card) && !isQueued(String(card.id)));
};

const getDecks = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.per_page) || 10;
    const skip = (page - 1) * limit;
    const dbQuery = nameSearchFilter(req.query.search);

    const queued = queuedPhotos();
    const decks = await Deck.find(dbQuery)
      .sort({ _id: 1 })
      .populate('cards')
      .skip(skip)
      .limit(limit);
    const decksResponse = await Promise.all(
      decks.map(async (deck) => {
        const learningCount = await deck.learningCount(req.currentUser!.id);
        return {
          ...deckDetail(deck, queued.has(String(deck.id))),
          has_unlearned_card: deck.cards.length > learningCount,
          created_at: deck.createdAt,
        };
      })
    );
    const deckCount = await Deck.count(dbQuery);
    const withoutPhoto = await decksNeedingPhoto(queued);

    res.status(200).json({
      success: true,
      data: {
        decks: decksResponse,
        page,
        total_page: Math.ceil(deckCount / limit),
        decks_without_photo: withoutPhoto.length,
      },
    });
  }
);

const showDeck = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const pending = isPhotoQueued(req.params.id);
    const deck = await Deck.findById(req.params.id);
    if (!deck) return next(new AppError('Deck not found!', 404));
    const withoutAudio = await cardsNeedingAudio(deck.id);

    res.status(200).json({
      success: true,
      data: {
        deck: {
          ...deckDetail(deck, pending),
          cards_without_audio: withoutAudio.length,
        },
      },
    });
  }
);

// POST /decks/:id/audio (SPEC-word-audio.md): queues the deck's cards that
// need audio and aren't in the queue already, and answers at once with their
// number. The audio comes later.
const createDeckAudio = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const deck = mongoose.isValidObjectId(req.params.id)
      ? await Deck.findById(req.params.id)
      : null;
    if (!deck) return next(new AppError('Deck not found!', 404));
    // With neither source set up, the queue would take nothing.
    if (!audioReady())
      return next(
        new AppError('MW_* or AI_VOICE_* settings must be set.', 503)
      );

    const cards = await cardsNeedingAudio(deck.id);
    queueAudio(cards.map((card) => String(card.id)));
    res.status(202).json({ success: true, data: { queued: cards.length } });
  }
);

// POST /decks/:id/photo (SPEC-deck-image.md): the form's press. It makes a
// new picture at once and answers with the deck as it is then: if an upload or
// the queue's picture landed meanwhile, the answer shows that one.
const createDeckPhoto = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const deck = mongoose.isValidObjectId(req.params.id)
      ? await Deck.findById(req.params.id)
      : null;
    if (!deck) return next(new AppError('Deck not found!', 404));
    if (!photoReady()) return next(new AppError(PHOTO_SETTINGS_MISSING, 503));
    if (photoSource(deck) === 'upload')
      return next(new AppError('The deck has an uploaded photo.', 409));

    const made = await makePhotoNow(deck);
    if (made === 'quota') return next(new AppError(QUOTA_USED_UP, 429));
    if (made === 'failed')
      return next(new AppError('The picture could not be made.', 502));
    // `pending` before the deck, as in showDeck.
    const pending = isPhotoQueued(String(deck.id));
    const now = await Deck.findById(deck.id);
    if (!now) return next(new AppError('Deck not found!', 404));

    res.status(200).json({
      success: true,
      data: { deck: deckDetail(now, pending) },
    });
  }
);

// POST /decks/photos (SPEC-deck-image.md): the list's press. It queues every
// deck that needs a picture and isn't waiting already, and answers at once
// with their number. The pictures come later.
const createDeckPhotos = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    if (!photoReady()) return next(new AppError(PHOTO_SETTINGS_MISSING, 503));

    const ids = await decksNeedingPhoto();
    queuePhotos(ids);
    res.status(202).json({ success: true, data: { queued: ids.length } });
  }
);

const createDeck = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const deck = await saveDeck(Deck.create(deckParams(req)));
    const pending = queueIfNeeded(deck);

    res.status(201).json({
      success: true,
      data: { deck: deckDetail(deck, pending) },
    });
  }
);

const updateDeck = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    // An upload replaces the AI's picture: from then on, the photo counts as
    // uploaded.
    const update = req.file
      ? { ...deckParams(req), $unset: { photoSource: 1, photoName: 1 } }
      : deckParams(req);
    const deck = await saveDeck(
      Deck.findByIdAndUpdate(req.params.id, update, {
        new: true,
        runValidators: true,
      })
    );
    if (!deck) return next(new AppError('Deck not found!', 404));
    const pending = queueIfNeeded(deck);

    res.status(200).json({
      success: true,
      data: { deck: deckDetail(deck, pending) },
    });
  }
);

const deleteDeck = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const deck = await Deck.findByIdAndDelete(req.params.id);
    if (!deck) return next(new AppError('Deck not found!', 404));

    res.status(204).end();
  }
);

const resizePhoto = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.file || process.env.NODE_ENV !== 'development') return next();

    req.file.filename = `resized-${req.file.filename}`;

    await sharp(req.file.path)
      .resize(500, 500)
      .toFile(`files/img/decks/${req.file.filename}`);

    next();
  }
);

const uploadPhoto = uploadDeckPhoto.single('file');

export {
  getDecks,
  showDeck,
  createDeckAudio,
  createDeckPhoto,
  createDeckPhotos,
  createDeck,
  updateDeck,
  deleteDeck,
  resizePhoto,
  uploadPhoto as uploadDeckPhoto,
};
