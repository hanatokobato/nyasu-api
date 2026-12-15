import mongoose, { Types } from 'mongoose';
import moment from 'moment';

const studyStreakSchema = new mongoose.Schema({
  user_id: {
    type: Types.ObjectId,
    required: true,
  },
  streak_days: {
    type: Number,
    required: true,
  },
  last_study_day: {
    type: String,
    required: true,
  },
});

studyStreakSchema.index({ user_id: 1 }, { unique: true });

const StudyStreak = mongoose.model('StudyStreak', studyStreakSchema);

// The date in Vietnam, YYYY-MM-DD: days end at midnight there, whatever time
// zone the server runs in.
const studyDay = (date: Date, daysBefore = 0) =>
  moment(date)
    .utcOffset('+07:00')
    .subtract(daysBefore, 'd')
    .format('YYYY-MM-DD');

const recordStudyDay = async (userId: string, now = new Date()) => {
  const streak = await StudyStreak.findOne({ user_id: userId });
  if (streak?.last_study_day === studyDay(now)) return;

  // Saves that race read the same streak, so they write the same values.
  await StudyStreak.updateOne(
    { user_id: userId },
    {
      streak_days:
        streak?.last_study_day === studyDay(now, 1)
          ? streak.streak_days + 1
          : 1,
      last_study_day: studyDay(now),
    },
    { upsert: true }
  );
};

// A streak lasts until a whole day passes without study.
const currentStreak = async (userId: string, now = new Date()) => {
  const streak = await StudyStreak.findOne({ user_id: userId });
  const studiedToday = streak?.last_study_day === studyDay(now);
  const kept = studiedToday || streak?.last_study_day === studyDay(now, 1);

  return { streakDays: streak && kept ? streak.streak_days : 0, studiedToday };
};

export { StudyStreak, recordStudyDay, currentStreak, studyDay };
