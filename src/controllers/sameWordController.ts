import { Request, Response } from 'express';
import { MAX_WORD } from '../ai/cardText';
import { AppError } from '../utils/appError';
import { catchAsync } from '../utils/catchAsync';
import { findSameWordCards } from '../utils/sameWordCards';

// Throws AppError 400 unless `word` is text of 1 to 60 characters after
// trimming. A repeated query parameter (?word=a&word=b) is a list, not text.
const sameWordInput = (query: unknown): string => {
  const { word } = (query ?? {}) as Record<string, unknown>;
  const typed = typeof word === 'string' ? word.trim() : '';
  if (typed === '' || typed.length > MAX_WORD) {
    throw new AppError(`The word must be 1 to ${MAX_WORD} characters.`, 400);
  }
  return typed;
};

// GET /cards/same-word (SPEC-repeated-word.md): the cards that already have
// the word, in any deck, for the line under Từ. It reads only.
const getSameWordCards = catchAsync(async (req: Request, res: Response) => {
  const cards = await findSameWordCards(sameWordInput(req.query));

  res.status(200).json({ success: true, data: { cards } });
});

export { getSameWordCards };
