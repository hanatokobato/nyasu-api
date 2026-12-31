import { NextFunction, Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { Learning, liveLearningsFilter } from '../models/learning';
import { currentStreak, recordStudyDay } from '../models/studyStreak';
import moment from 'moment';
import { Card, CardDoc } from '../models/card';
import { Reminder } from '../models/reminder';
import { catchIfDone } from '../pokedex/encounters';
import { addPartnerWords } from '../pokedex/partner';
import { withLevelExamples } from '../sentences/levelExamples';
import { queueSentences } from '../sentences/sentenceQueue';
import { practiceCards } from '../utils/practiceCards';
import { afterReview, firstReviewAt } from '../utils/reviewSchedule';
import { shuffle, uniq } from 'lodash';

interface ILearningParams {
  card_ids?: string[];
  deck_id?: string;
}

const WORD_LEVELS = ['level_1', 'level_2', 'level_3', 'level_4', 'level_5'];

const learningParams: (req: Request) => ILearningParams = (req: Request) => {
  const allowedFields = ['card_ids', 'deck_id'];
  const permittedParams: { [key: string]: any } = {};
  Object.keys(req.body).forEach((el) => {
    if (allowedFields.includes(el)) permittedParams[el] = req.body[el];
  });
  return permittedParams;
};

// What a study save gives the game: the words for the partner, then the catch.
// The save stands even if either write fails, and neither stops the other.
const rewardStudy = async (userId: string, words: number) => {
  await addPartnerWords(userId, words).catch((err) => console.error(err));
  await catchIfDone(userId, new Date()).catch((err) => console.error(err));
};

const getLearnings = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.currentUser!.id;
    const mine = await liveLearningsFilter(userId);

    const levelCounts = await Promise.all(
      WORD_LEVELS.map((level, index) =>
        Learning.count({ ...mine, level: index + 1 })
      )
    );
    const wordLevels: { [key: string]: number } = {};
    WORD_LEVELS.forEach((level, index) => {
      wordLevels[level] = levelCounts[index];
    });

    const current = new Date();
    const nextOneHour = moment(current).add(1, 'h').toDate();
    const waitReviewCount = await Learning.count({
      ...mine,
      next_review_at: {
        $gt: current,
        $lte: nextOneHour,
      },
    });
    const currReviewCount = await Learning.count({
      ...mine,
      next_review_at: {
        $lte: current,
      },
    });
    const upcoming = await Learning.findOne(mine, null, {
      sort: { next_review_at: 1 },
    });
    const { streakDays, studiedToday } = await currentStreak(userId, current);

    res.status(200).json({
      success: true,
      data: {
        word_levels: wordLevels,
        curr_review_count: currReviewCount,
        wait_review_count: waitReviewCount,
        upcoming: upcoming?.next_review_at,
        streak_days: streakDays,
        studied_today: studiedToday,
      },
    });
  }
);

const getReviews = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const current = new Date();
    const reviews = await Learning.find({
      next_review_at: {
        $lte: current,
      },
      user_id: req.currentUser!.id,
    }).populate<{ card: CardDoc | null }>('card');

    // A learning outlives its card when the card is deleted; skip those.
    const learned = shuffle(reviews).flatMap(({ card, level }) =>
      card ? [{ card, level }] : []
    );

    res.status(200).json({
      success: true,
      data: { cards: await withLevelExamples(learned) },
    });
  }
);

const getPractice = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const cards = await practiceCards(req.currentUser!.id);

    res.status(200).json({ success: true, data: { cards } });
  }
);

const addLearning = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const added_at = new Date();
    const params = {
      ...learningParams(req),
      added_at,
      next_review_at: firstReviewAt(added_at),
      level: 1,
      user_id: req.currentUser?.id,
    };

    let insertData;
    if (params.deck_id && !params.card_ids) {
      const cards = await Card.find({ deck_id: params.deck_id });
      insertData = cards.map((card) => {
        return { ...params, card_id: card._id };
      });
    } else if (params.card_ids) {
      insertData = params.card_ids.map((cardId) => {
        return { ...params, card_id: cardId };
      });
    }
    // Words the learner already has fail on the unique index; the others are
    // still saved.
    const newWords = await Learning.insertMany(insertData, {
      ordered: false,
    }).then(
      (learnings) => learnings.length,
      (e: any): number => e.insertedDocs?.length ?? 0
    );
    if (insertData && insertData.length > 0) {
      await recordStudyDay(req.currentUser!.id);
      await rewardStudy(req.currentUser!.id, newWords);
    }

    res.status(201).json({
      success: true,
      data: {},
    });
  }
);

const editLearningsAttributes = async (
  userId: string,
  cardIds: string[],
  isPassed = true
) => {
  const current = new Date();
  const learnings = await Learning.find({
    card_id: {
      $in: cardIds,
    },
    user_id: userId,
  });
  // Read before the edit: a save sent twice finds nothing due the second time.
  const dueCards = learnings
    .filter((l) => l.next_review_at && l.next_review_at <= current)
    .map((l) => String(l.card_id));
  learnings.forEach((learning) => {
    learning.last_reviewed_at = current;
    learning.set(afterReview(learning.level, isPassed, current));
  });
  return { learnings, dueCards };
};

const updateLearnings = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { passed_cards: passedCards, failed_cards: failedCards } = req.body;
    const passed = await editLearningsAttributes(
      req.currentUser!.id,
      passedCards,
      true
    );
    const failed = await editLearningsAttributes(
      req.currentUser!.id,
      failedCards,
      false
    );
    const editedLearnings = [...passed.learnings, ...failed.learnings];

    await Learning.bulkSave(editedLearnings);
    if (editedLearnings.length > 0) {
      await recordStudyDay(req.currentUser!.id);
      // Re-arms the reminder email. No upsert: without a document they're off.
      await Reminder.updateOne(
        { user_id: req.currentUser!.id },
        { $set: { reviewed_at: new Date() } }
      );
      await rewardStudy(
        req.currentUser!.id,
        uniq([...passed.dueCards, ...failed.dueCards]).length
      );
    }
    // The answer doesn't wait: the AI writes the new sentences of the words
    // that moved up a little later, or leaves them without. Only words that were
    // due, so a save sent twice asks once.
    queueSentences(passed.dueCards).catch((err) => console.error(err));

    res.status(200).json({
      success: true,
      data: {},
    });
  }
);

export {
  addLearning,
  getLearnings,
  getPractice,
  getReviews,
  updateLearnings,
};
