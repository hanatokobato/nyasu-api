import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { safeEqual } from '../utils/linkTokens';

// For the endpoints only the Apps Script calls.
const requireMailSecret = (req: Request, res: Response, next: NextFunction) => {
  const secret = process.env.MAIL_SECRET;
  if (!secret) return next(new AppError('Mail is not set up.', 503));
  if (!safeEqual(secret, req.get('X-Mail-Secret'))) {
    return next(new AppError('Invalid mail secret.', 401));
  }
  next();
};

export { requireMailSecret };
