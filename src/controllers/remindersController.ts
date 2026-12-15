import { NextFunction, Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/appError';
import { Reminder } from '../models/reminder';
import { User } from '../models/user';
import { Learning } from '../models/learning';
import { Card } from '../models/card';
import { safeEqual, unsubscribeToken } from '../utils/linkTokens';

const ISO_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

const getReminder = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const reminder = await Reminder.findOne({ user_id: req.currentUser!.id });
    res.status(200).json({
      success: true,
      data: { enabled: reminder?.enabled ?? false },
    });
  }
);

const updateReminder = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { enabled } = req.body;
    if (typeof enabled !== 'boolean') {
      return next(new AppError('enabled must be true or false.', 400));
    }
    const userId = req.currentUser!.id;
    if (
      enabled &&
      !(await User.exists({ _id: userId, emailConfirmedAt: { $ne: null } }))
    ) {
      return next(new AppError('Xác nhận email để bật nhắc nhở.', 403));
    }

    // Turning on clears reminded_at, so words already due get an email.
    await Reminder.updateOne(
      { user_id: userId },
      {
        $set: enabled
          ? { enabled: true, reminded_at: null }
          : { enabled: false },
      },
      { upsert: true }
    );
    res.status(200).json({ success: true, data: { enabled } });
  }
);

// Any bad link gets the same answer, so it doesn't tell which accounts exist.
const unsubscribe = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { user: userId, token } = req.body;
    const user =
      typeof userId === 'string' && /^[0-9a-f]{24}$/.test(userId)
        ? await User.exists({ _id: userId })
        : null;
    if (!user || !safeEqual(unsubscribeToken(userId), token)) {
      return next(new AppError('Liên kết tắt nhắc nhở không hợp lệ.', 400));
    }

    await Reminder.updateOne(
      { user_id: user._id },
      { $set: { enabled: false } }
    );
    res.status(200).json({ success: true });
  }
);

// Only reads: the script reports what it sent through /sent, so a response
// lost while Render wakes up never drops a reminder.
const getDue = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const asOf = new Date();
    const reminders = await Reminder.find({
      enabled: true,
      $or: [
        { reminded_at: null },
        { $expr: { $gt: ['$reviewed_at', '$reminded_at'] } },
      ],
    });
    const users = await User.find({
      _id: { $in: reminders.map((reminder) => reminder.user_id) },
      emailConfirmedAt: { $ne: null },
    });

    const list = [];
    for (const user of users) {
      // Learnings outlive deleted cards and never show up in a review.
      const [due] = await Learning.aggregate([
        { $match: { user_id: user._id, next_review_at: { $lte: asOf } } },
        {
          $lookup: {
            from: Card.collection.name,
            localField: 'card_id',
            foreignField: '_id',
            as: 'card',
          },
        },
        { $match: { 'card.0': { $exists: true } } },
        { $count: 'n' },
      ]);
      if (!due) continue;
      list.push({
        user_id: String(user._id),
        email: user.email,
        due_count: due.n,
        unsubscribe_token: unsubscribeToken(String(user._id)),
      });
    }

    res.status(200).json({
      success: true,
      data: { as_of: asOf.toISOString(), reminders: list },
    });
  }
);

// Marks with the /due time, so a review saved while the emails were going
// out still re-arms the learner.
const markSent = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { user_ids: userIds, as_of: asOf } = req.body;
    if (
      !Array.isArray(userIds) ||
      userIds.length === 0 ||
      !userIds.every(
        (id) => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id)
      ) ||
      typeof asOf !== 'string' ||
      !ISO_TIME.test(asOf) ||
      Number.isNaN(Date.parse(asOf))
    ) {
      return next(new AppError('user_ids and as_of are required.', 400));
    }

    await Reminder.updateMany(
      { user_id: { $in: userIds }, enabled: true },
      { $set: { reminded_at: new Date(asOf) } }
    );
    res.status(200).json({ success: true });
  }
);

export { getReminder, updateReminder, unsubscribe, getDue, markSent };
