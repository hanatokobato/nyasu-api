import { User, UserDoc } from '../models/user';
import { RevokedToken } from '../models/revokedToken';
import { createHash } from 'crypto';
import jwt, { Secret } from 'jsonwebtoken';
import { promisify } from 'util';
import { catchAsync } from '../utils/catchAsync';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';

const signToken = (id: string, email: string) => {
  return jwt.sign({ id, email }, process.env.JWT_SECRET as Secret, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

const createSendToken = (user: UserDoc, statusCode: number, res: Response) => {
  const token = signToken(user._id, user.email);

  res.status(statusCode).json({
    success: true,
    token,
    data: {
      user,
    },
  });
};

// Revoked tokens are stored hashed, so the list holds no emails or user ids.
const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

const signup = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, password, password_confirm: passwordConfirm } = req.body;

    const newUser = await User.create({
      email,
      password,
      passwordConfirm,
    });

    createSendToken(newUser, 201, res);
  }
);

const login = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Email and Password are required!', 400));
    }

    const user = await User.findOne({ email }).select('+password');
    const isValidPassword = await user?.isValidPassword(
      password,
      user.password
    );
    if (!user || !isValidPassword) {
      return next(new AppError('Incorrect Email or Passowrd!', 401));
    }

    createSendToken(user, 200, res);
  }
);

// Revokes only the token of this request, which protect has already checked,
// so the user's other browsers stay logged in.
const logout = catchAsync(async (req: Request, res: Response) => {
  const token = req.headers.authorization!.split(' ')[1];
  const { exp } = jwt.decode(token) as IJwtPayload;
  await RevokedToken.updateOne(
    { token_hash: hashToken(token) },
    { $setOnInsert: { expires_at: new Date(exp * 1000) } },
    { upsert: true }
  );
  res.status(200).json({ success: true });
});

const currentUser = (req: Request, res: Response) => {
  res.status(200).json({ success: true, data: { user: req.currentUser } });
};

const protect = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) return next(new AppError('Please log in and try again!', 401));

    let decoded: IJwtPayload;
    try {
      decoded = (await promisify<string, Secret>(jwt.verify)(
        token,
        process.env.JWT_SECRET as Secret
      )) as unknown as IJwtPayload;
    } catch (err) {
      return next(
        new AppError('Invalid or expired token! Please log in again.', 401)
      );
    }

    if (await RevokedToken.exists({ token_hash: hashToken(token) })) {
      return next(new AppError('Logged out! Please log in again.', 401));
    }

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) return next(new AppError('The token is invalid!', 401));

    if (currentUser.changedPasswordAfter(decoded.iat)) {
      return next(new AppError('Password changed! Please log in again.', 401));
    }

    req.currentUser = currentUser;
    next();
  }
);

const requireAdmin = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    if (req.currentUser?.role !== 'ADMIN')
      return next(new AppError('Unauthorized.', 401));

    next();
  }
);

export { signup, login, logout, protect, currentUser, requireAdmin };
