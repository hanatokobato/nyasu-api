import { NextFunction, Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { todaysStory } from '../utils/todaysStory';

const createStory = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const story = await todaysStory(req.currentUser!.id);

    // Without a story, `data` is empty: the learner has too few words.
    res.status(200).json({ success: true, data: { story } });
  }
);

export { createStory };
