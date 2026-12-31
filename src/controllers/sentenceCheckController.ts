import { NextFunction, Request, Response } from 'express';
import { Card } from '../models/card';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/appError';
import { checkSentence, sentenceText } from '../ai/checkSentence';

// Stores and logs nothing: the sentence is the learner's own
// (SPEC-write-sentence.md).
const createSentenceCheck = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const card = await Card.findById(req.params.id);
    if (!card) return next(new AppError('Card not found!', 404));

    const check = await checkSentence(sentenceText(card, req.body));
    res.status(200).json({ success: true, data: { check } });
  }
);

export { createSentenceCheck };
