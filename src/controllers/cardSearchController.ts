import { Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { catchAsync } from '../utils/catchAsync';
import { findCards, MAX_SEARCH } from '../utils/wordSearch';

// A repeated query parameter (?q=a&q=b) is a list, not text.
const searchInput = (q: unknown): string => {
  const typed = typeof q === 'string' ? q.normalize('NFC').trim() : '';
  if (typed === '' || typed.length > MAX_SEARCH) {
    throw new AppError(
      `The search must be 1 to ${MAX_SEARCH} characters.`,
      400
    );
  }
  return typed;
};

// GET /cards/search: the cards of every deck with the text in their word or
// meaning, for the admin's Tìm từ page. It reads only.
const getCardSearch = catchAsync(async (req: Request, res: Response) => {
  const data = await findCards(searchInput(req.query.q));

  res.status(200).json({ success: true, data });
});

export { getCardSearch };
