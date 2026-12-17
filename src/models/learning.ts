import mongoose, { Types } from 'mongoose';
import { AppError } from '../utils/appError';
import { Card } from './card';

const learningSchema = new mongoose.Schema(
  {
    user_id: {
      type: Types.ObjectId,
      required: true,
    },
    card_id: {
      type: Types.ObjectId,
      required: true,
    },
    deck_id: {
      type: Types.ObjectId,
    },
    added_at: {
      type: Date,
    },
    last_reviewed_at: {
      type: Date,
    },
    next_review_at: {
      type: Date,
    },
    level: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

learningSchema.pre('validate', function (next) {
  if (this.card_id || this.deck_id) return next();

  next(new AppError('Must provide Card ID or Deck ID', 403));
});

learningSchema.virtual('card', {
  ref: 'Card',
  foreignField: '_id',
  localField: 'card_id',
  justOne: true,
});

learningSchema.index({ user_id: 1, card_id: 1 }, { unique: true });

const Learning = mongoose.model('Learning', learningSchema);

// Older card deletes left learnings behind. The review list skips those, so
// counts of a learner's words skip them too.
const liveLearningsFilter = async (
  userId: string
): Promise<{ user_id: string; card_id: { $in: Types.ObjectId[] } }> => {
  const cardIds = await Learning.distinct('card_id', { user_id: userId });
  const liveCardIds = await Card.distinct('_id', { _id: { $in: cardIds } });
  return { user_id: userId, card_id: { $in: liveCardIds } };
};

// Learnings saved before levels kept a running count in remember_times, which
// the chart showed as level 1 for 1-10, level 2 for 11-20 and so on. Each keeps
// that level, capped at 5, and its next review date. remember_times stays,
// unused, so the old count is not lost. Matches nothing once done.
const migrateRememberTimes = () =>
  Learning.collection.updateMany({ level: { $exists: false } }, [
    {
      $set: {
        level: { $min: [5, { $ceil: { $divide: ['$remember_times', 10] } }] },
      },
    },
  ]);

export { Learning, liveLearningsFilter, migrateRememberTimes };
