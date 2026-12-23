import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/appError';
import { DeckContext, fillCard, fillText } from '../ai/fillCard';
import { Deck } from '../models/deck';
import { findSameWordCards } from '../utils/sameWordCards';

// Only guards the message size: a deck never holds that many cards of a word.
const MAX_AVOID_MEANINGS = 20;

// The deck named by `deck_id`, with the meanings it already has for the word
// (SPEC-repeated-word.md). Absent, null or '' means no deck. Anything else
// must name a deck: AppError 404, so the AI is never called for a wrong one.
const deckContext = async (
  deckId: unknown,
  word: string
): Promise<DeckContext | undefined> => {
  if (deckId === undefined || deckId === null || deckId === '') return;
  const deck =
    typeof deckId === 'string' && mongoose.isValidObjectId(deckId)
      ? await Deck.findById(deckId)
      : null;
  if (!deck) throw new AppError('Deck not found!', 404);

  const avoidMeanings = (await findSameWordCards(word))
    .filter((card) => card.deck_id === deck.id)
    .map((card) => card.translate)
    .filter((meaning) => meaning !== '')
    .slice(0, MAX_AVOID_MEANINGS);
  return {
    name: deck.name,
    description: (deck.description ?? '').trim(),
    avoidMeanings,
  };
};

// POST /cards/fill (SPEC-card-fill.md): a draft of a new card's fields from the
// word the admin typed, and the admin's own sentence if there is one. With a
// deck_id, the AI also gets the deck and its meanings for the word. When the
// word looks wrong, a suggestion comes with the draft or instead of it.
const createCardFill = catchAsync(async (req: Request, res: Response) => {
  // Throws AppError 400 on a blank or too-long word, or a too-long sentence or
  // meaning.
  const text = fillText(req.body);

  // Throws AppError 404 when deck_id names no deck.
  const deck = await deckContext(req.body?.deck_id, text.word);

  // Throws AppError: 503 when an AI_* setting is missing, 429 when the free
  // quota is used up, 502 on any other provider or schema failure.
  const filled = await fillCard(text, deck);

  // Nothing is stored: a card is written only when the admin presses Lưu.
  res.status(200).json({ success: true, data: filled });
});

export { createCardFill };
