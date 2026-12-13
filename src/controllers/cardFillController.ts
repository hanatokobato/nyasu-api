import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { fillCard, fillText } from '../ai/fillCard';

// POST /cards/fill (SPEC-card-fill.md): a draft of a new card's fields from the
// word the admin typed, and the admin's own sentence if there is one.
const createCardFill = catchAsync(async (req: Request, res: Response) => {
  // Throws AppError 400 on a blank or too-long word, or a too-long sentence.
  const text = fillText(req.body);

  // Throws AppError: 503 when an AI_* setting is missing, 429 when the free
  // quota is used up, 502 on any other provider or schema failure.
  const fields = await fillCard(text);

  // Nothing is stored: a card is written only when the admin presses Lưu.
  res.status(200).json({ success: true, data: { fields } });
});

export { createCardFill };
