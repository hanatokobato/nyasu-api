import mongoose from 'mongoose';
import { studyDay } from './studyStreak';

const mailCounterSchema = new mongoose.Schema({
  day: {
    type: String,
    required: true,
  },
  confirmations: {
    type: Number,
    required: true,
  },
});

mailCounterSchema.index({ day: 1 }, { unique: true });

const MailCounter = mongoose.model(
  'MailCounter',
  mailCounterSchema,
  'mail_counters'
);

const dailyLimit = () => {
  const limit = parseInt(process.env.CONFIRMATION_EMAIL_DAILY_LIMIT ?? '', 10);
  return Number.isNaN(limit) || limit < 0 ? 20 : limit;
};

// Counted before sending, so a failed send still uses up one of the day's
// confirmation emails.
const reserveConfirmationEmail = async (now = new Date()) => {
  const counter = await MailCounter.findOneAndUpdate(
    { day: studyDay(now) },
    { $inc: { confirmations: 1 } },
    { upsert: true, new: true }
  );
  return counter.confirmations <= dailyLimit();
};

export { MailCounter, reserveConfirmationEmail };
