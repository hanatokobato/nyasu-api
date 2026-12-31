import { orderBy, shuffle } from 'lodash';
import { Card, CardDoc } from '../models/card';
import { Learning, liveLearningsFilter } from '../models/learning';

const PRACTICE_CARDS = 10;

// The words a learner writes a sentence with (SPEC-write-sentence.md): first
// the ones answered wrong at their last review, then the ones studied last. In
// mixed order, so the page doesn't open with the same word each time.
const practiceCards = async (userId: string): Promise<CardDoc[]> => {
  const learnings = await Learning.find(
    await liveLearningsFilter(userId),
    'card_id level last_reviewed_at added_at'
  ).lean();
  const picked = orderBy(
    learnings,
    [
      // A right answer moves a word to level 2 or more (reviewSchedule.ts), so
      // a reviewed word at level 1 was answered wrong.
      (l) => l.level === 1 && !!l.last_reviewed_at,
      (l) => (l.last_reviewed_at ?? l.added_at)?.getTime() ?? 0,
    ],
    ['desc', 'desc']
  ).slice(0, PRACTICE_CARDS);
  const cards = await Card.find({ _id: { $in: picked.map((l) => l.card_id) } });
  return shuffle(cards);
};

export { practiceCards };
