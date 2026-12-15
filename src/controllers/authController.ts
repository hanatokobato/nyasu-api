import { User, UserDoc } from '../models/user';
import { RevokedToken } from '../models/revokedToken';
import { createHash } from 'crypto';
import jwt, { Secret } from 'jsonwebtoken';
import { promisify } from 'util';
import { catchAsync } from '../utils/catchAsync';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import {
  confirmationLink,
  confirmationToken,
  safeEqual,
} from '../utils/linkTokens';
import { sendConfirmationEmail } from '../utils/mailer';
import { reserveConfirmationEmail } from '../models/mailCounter';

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

const releaseConfirmationSlot = (user: UserDoc) =>
  User.updateOne({ _id: user._id }, { $unset: { confirmationSentAt: 1 } });

// A failed send frees the 10-minute slot, so the learner can retry at once.
const sendConfirmation = async (user: UserDoc) => {
  const id = String(user._id);
  try {
    await sendConfirmationEmail(user.email, confirmationLink(id, user.email));
    return true;
  } catch (err) {
    console.error(
      `Confirmation email to user ${id} failed: ${(err as Error).message}`
    );
    await releaseConfirmationSlot(user);
    return false;
  }
};

const sendSignupConfirmation = async (user: UserDoc) => {
  if (!(await reserveConfirmationEmail())) {
    console.warn(
      `Confirmation email not sent to user ${user._id}: daily limit reached`
    );
    return;
  }

  await User.updateOne({ _id: user._id }, { confirmationSentAt: new Date() });
  await sendConfirmation(user);
};

const signup = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, password, password_confirm: passwordConfirm } = req.body;

    const newUser = await User.create({
      email,
      password,
      passwordConfirm,
    });

    createSendToken(newUser, 201, res);
    // Not awaited: signup never fails or waits because of the email.
    sendSignupConfirmation(newUser).catch((err) => console.error(err));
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

// Any bad link gets the same answer, so it doesn't tell which accounts exist.
const confirmEmail = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { user: userId, token } = req.body;
    const user =
      typeof userId === 'string' && /^[0-9a-f]{24}$/.test(userId)
        ? await User.findById(userId)
        : null;
    if (
      !user ||
      !safeEqual(confirmationToken(String(user._id), user.email), token)
    ) {
      return next(new AppError('Liên kết xác nhận không hợp lệ.', 400));
    }

    await User.updateOne(
      { _id: user._id, emailConfirmedAt: null },
      { $set: { emailConfirmedAt: new Date() } }
    );
    res.status(200).json({ success: true });
  }
);

const resendConfirmation = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const user = await User.findById(req.currentUser!.id);
    if (!user) return next(new AppError('The token is invalid!', 401));
    if (user.emailConfirmedAt) {
      return next(new AppError('Email đã được xác nhận.', 400));
    }

    // One conditional update claims the slot, so a double click sends one
    // email and the other request gets the 429.
    const now = new Date();
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const { modifiedCount } = await User.updateOne(
      {
        _id: user._id,
        emailConfirmedAt: null,
        $or: [
          { confirmationSentAt: null },
          { confirmationSentAt: { $lte: tenMinutesAgo } },
        ],
      },
      { $set: { confirmationSentAt: now } }
    );
    if (modifiedCount === 0) {
      return next(new AppError('Vui lòng đợi vài phút rồi thử lại.', 429));
    }

    if (!(await reserveConfirmationEmail(now))) {
      await releaseConfirmationSlot(user);
      return next(
        new AppError(
          'Hôm nay Mochi đã gửi đủ email xác nhận. Bạn hãy thử lại vào ngày mai.',
          429
        )
      );
    }

    if (!(await sendConfirmation(user))) {
      return next(
        new AppError('Chưa gửi được email xác nhận. Vui lòng thử lại.', 502)
      );
    }
    res.status(200).json({ success: true });
  }
);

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

export {
  signup,
  login,
  logout,
  protect,
  currentUser,
  requireAdmin,
  confirmEmail,
  resendConfirmation,
};
