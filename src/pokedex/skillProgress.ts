import { partition, shuffle, sum } from 'lodash';
import { SkillLearning } from '../models/skillLearning';
import { recordStudyDay } from '../models/studyStreak';
import { AppError } from '../utils/appError';
import { afterReview, firstReviewAt } from '../utils/reviewSchedule';
import { addPartnerWords } from './partner';
import { Skill, SKILLS, skillsOf } from './skills';
import { readPokedex } from './slots';

// How many other skills a review gets for its wrong answers.
const OTHER_SKILLS = 20;

export interface SkillView extends Skill {
  state: 'locked' | 'learning' | 'unlocked';
  next_review_at: Date | null;
}

// How the word of one skill went in a review.
export interface SkillResult {
  key: string;
  // Whether the first answer was right. It decides the next review.
  first_try: boolean;
  // Whether any answer was right. It unlocks the skill.
  right: boolean;
}

const withProgress = async (
  userId: string,
  skills: readonly Skill[]
): Promise<SkillView[]> => {
  const learned = await SkillLearning.find({
    user_id: userId,
    skill: { $in: skills.map((skill) => skill.key) },
  });
  return skills.map((skill) => {
    const progress = learned.find((doc) => doc.skill === skill.key);
    if (!progress) return { ...skill, state: 'locked', next_review_at: null };
    return {
      ...skill,
      state: progress.unlocked_at ? 'unlocked' : 'learning',
      next_review_at: progress.next_review_at,
    };
  });
};

// The skills of a Pokémon in the learner's Pokédex, with their progress.
export const pokemonSkills = async (
  userId: string,
  pokemonId: number
): Promise<SkillView[]> => {
  const inPokedex = await readPokedex(userId);
  if (!inPokedex.has(pokemonId)) {
    throw new AppError('Bạn chưa có Pokémon này.', 404);
  }
  return withProgress(userId, skillsOf(pokemonId));
};

// What the partner can use in battle, in the order its window shows them.
export const unlockedSkillNames = async (userId: string, pokemonId: number) => {
  const skills = await withProgress(userId, skillsOf(pokemonId));
  return skills
    .filter((skill) => skill.state === 'unlocked')
    .map((skill) => skill.name);
};

// Skill words keep the streak and help the partner grow, as any word does. They
// never catch the day's Pokémon and never touch the reminder emails.
const rewardWords = async (userId: string, words: number, now: Date) => {
  await recordStudyDay(userId, now);
  // The words stay saved when the partner's write fails.
  await addPartnerWords(userId, words).catch((err) => console.error(err));
};

// Saves a word after the learn page. A word learned before keeps its progress
// and doesn't count as studied again.
export const learnSkill = async (userId: string, key: string, now: Date) => {
  const inPokedex = await readPokedex(userId);
  const hasSkill = (id: number) =>
    skillsOf(id).some((skill) => skill.key === key);
  if (![...inPokedex.keys()].some(hasSkill)) {
    throw new AppError('Bạn chưa có Pokémon nào có kỹ năng này.', 404);
  }

  const isNew = await SkillLearning.create({
    user_id: userId,
    skill: key,
    level: 1,
    next_review_at: firstReviewAt(now),
  }).then(
    () => true,
    (err) => {
      if ((err as { code?: number }).code !== 11000) throw err;
      return false;
    }
  );
  if (isNew) await rewardWords(userId, 1, now);
};

const dueFilter = (userId: string, now: Date) => ({
  user_id: userId,
  skill: { $in: SKILLS.map((skill) => skill.key) },
  next_review_at: { $lte: now },
});

export const skillsDueCount = (userId: string, now: Date) =>
  SkillLearning.countDocuments(dueFilter(userId, now));

// The due words, and other skills for the wrong answers, both mixed.
export const skillReviews = async (userId: string, now: Date) => {
  const all = shuffle(await withProgress(userId, SKILLS));
  const [skills, others] = partition(
    all,
    ({ next_review_at }) => next_review_at !== null && next_review_at <= now
  );
  return { skills, others: others.slice(0, OTHER_SKILLS) };
};

// Saves the words answered in a review. Only due words count.
export const saveSkillResults = async (
  userId: string,
  results: readonly SkillResult[],
  now: Date
) => {
  const due = await SkillLearning.find(dueFilter(userId, now));
  const saved = await Promise.all(
    due.map(async (doc) => {
      const result = results.find(({ key }) => key === doc.skill);
      if (!result) return 0;

      // Only while its review is still the one read above: of two saves at
      // once, one counts.
      const { modifiedCount } = await SkillLearning.updateOne(
        { _id: doc._id, next_review_at: doc.next_review_at },
        {
          ...afterReview(doc.level, result.first_try && result.right, now),
          last_reviewed_at: now,
          unlocked_at: doc.unlocked_at ?? (result.right ? now : null),
        }
      );
      return modifiedCount;
    })
  );
  const words = sum(saved);
  if (words > 0) await rewardWords(userId, words, now);
};
