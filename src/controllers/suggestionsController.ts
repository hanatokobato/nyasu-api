import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { suggestWords, suggestionInput } from '../ai/suggestWords';
import { Card } from '../models/card';
import { Deck } from '../models/deck';
import { AppError } from '../utils/appError';
import { catchAsync } from '../utils/catchAsync';

// Every card's word, newest first.
const allDeckWords = async (): Promise<string[]> => {
  const cards = await Card.find({}, { 'fields.word': 1 })
    .sort({ _id: -1 })
    .lean<{ fields?: { word?: unknown } }[]>();
  return cards.flatMap((card) =>
    typeof card.fields?.word === 'string' ? [card.fields.word] : []
  );
};

// POST /decks/:id/suggestions (SPEC-word-suggest.md): up to 10 words for the
// deck, each a draft of a card's fields, none of them in any deck.
const createSuggestions = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    // Throws AppError 400 on a too-long request or a bad exclude list.
    const input = suggestionInput(req.body);

    const deck = mongoose.isValidObjectId(req.params.id)
      ? await Deck.findById(req.params.id)
      : null;
    if (!deck) return next(new AppError('Deck not found!', 404));

    // Every word of every deck: a suggestion is never one of them.
    const deckWords = await allDeckWords();

    // Throws AppError: 503 when an AI_* setting is missing, 429 when the free
    // quota is used up, 502 on any other provider failure or a broken answer.
    const suggestions = await suggestWords(deck, input, deckWords);

    // Nothing is stored: cards are written only by Lưu tất cả.
    res.status(200).json({ success: true, data: { suggestions } });
  }
);

export { createSuggestions };
