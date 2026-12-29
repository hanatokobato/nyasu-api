import moment from 'moment';

// Days until the next review at each level. A right answer moves a word up a
// level and a wrong one back to level 1, so known words come back less often.
const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30];

// The first review comes within the hour; later ones follow the levels.
export const firstReviewAt = (now: Date) => moment(now).add(60, 'm').toDate();

export const afterReview = (level: number, passed: boolean, now: Date) => {
  const newLevel = passed
    ? Math.min(level + 1, REVIEW_INTERVAL_DAYS.length)
    : 1;
  return {
    level: newLevel,
    next_review_at: moment(now)
      .add(REVIEW_INTERVAL_DAYS[newLevel - 1], 'd')
      .toDate(),
  };
};
