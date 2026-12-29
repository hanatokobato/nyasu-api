import { NextFunction, Request, Response } from 'express';
import {
  learnSkill,
  pokemonSkills,
  saveSkillResults,
  SkillResult,
  skillReviews,
} from '../pokedex/skillProgress';
import { AppError } from '../utils/appError';
import { catchAsync } from '../utils/catchAsync';

const getSkills = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const skills = await pokemonSkills(
      req.currentUser!.id,
      Number(req.params.id)
    );

    res.status(200).json({ success: true, data: { skills } });
  }
);

const postSkill = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    await learnSkill(req.currentUser!.id, req.params.key, new Date());

    res.status(201).json({ success: true, data: {} });
  }
);

const getReviews = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const reviews = await skillReviews(req.currentUser!.id, new Date());

    res.status(200).json({ success: true, data: reviews });
  }
);

const isResult = (result: any): result is SkillResult =>
  typeof result?.key === 'string' &&
  typeof result.first_try === 'boolean' &&
  typeof result.right === 'boolean';

const putReviews = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const results = req.body?.results;
    if (!Array.isArray(results) || !results.every(isResult)) {
      return next(
        new AppError('Each result needs key, first_try and right.', 400)
      );
    }
    await saveSkillResults(req.currentUser!.id, results, new Date());

    res.status(200).json({ success: true, data: {} });
  }
);

export { getReviews, getSkills, postSkill, putReviews };
