import { NextFunction, Request, Response } from 'express';
import { Card } from '../models/card';
import { Translation } from '../models/translation';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/appError';
import { aiModel } from '../ai/client';
import {
  CardText,
  Explanation,
  PROMPT_VERSION,
  cacheKey,
  cardText,
  translateCard,
} from '../ai/translateCard';

const DUPLICATE_KEY = 11000;

// word and example_en come from the card asked about, even on a cache hit,
// because the key ignores the word's case.
const sendTranslation = (
  res: Response,
  text: CardText,
  explanation: Explanation,
  cached: boolean
) => {
  const { ipa, meaning_vi, example_vi, extra_example_en, extra_example_vi } =
    explanation;
  res.status(200).json({
    success: true,
    data: {
      translation: {
        word: text.word,
        ipa,
        meaning_vi,
        example_en: text.sentence,
        example_vi,
        extra_example_en,
        extra_example_vi,
        cached,
      },
    },
  });
};

const createTranslation = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const card = await Card.findById(req.params.id);
    if (!card) return next(new AppError('Card not found!', 404));

    const text = cardText(card);
    const key = cacheKey(text);
    const hit = await Translation.findOne({ key });
    if (hit) return sendTranslation(res, text, hit, true);

    const explanation = await translateCard(text);
    // Two presses on the same new text at once both get this far. The later
    // save then meets the earlier one's row, which serves just as well.
    await Translation.create({
      key,
      word: text.word,
      example_en: text.sentence,
      ...explanation,
      model: aiModel(),
      prompt_version: PROMPT_VERSION,
    }).catch((e) => {
      if (e?.code !== DUPLICATE_KEY) throw e;
    });
    sendTranslation(res, text, explanation, false);
  }
);

export { createTranslation };
