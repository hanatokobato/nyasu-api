import { uniqBy } from 'lodash';
import {
  MIN_WORDS,
  PROMPT_VERSION,
  STORY_MODEL,
  StorySentence,
  StoryWord,
  writeStory,
} from '../ai/dailyStory';
import { Card, CardDoc } from '../models/card';
import { DailyStory, DailyStoryRow } from '../models/dailyStory';
import { Partner } from '../models/partner';
import { studyDay } from '../models/studyStreak';
import { speciesName } from '../pokedex/pokemon';
import { wordKey } from './normalText';
import { studyList } from './practiceCards';

// The most words one story gets: more make it strange.
const MAX_WORDS = 5;
// The hero of a learner without a partner.
const NYASU = 'Nyasu';

export interface TodaysStory {
  hero: { pokemon_id?: number; name: string };
  sentences: StorySentence[];
  cards: CardDoc[];
}

const heroName = (heroId: number | null): string =>
  heroId === null ? NYASU : speciesName(heroId);

// The words the next story is about. Two cards with one word count as one, and
// an old card without text is left out.
const storyWords = async (userId: string): Promise<StoryWord[]> => {
  const words = (await studyList(userId)).map((card) => ({
    card_id: String(card.id),
    word: String(card.get('fields.word') ?? ''),
    meaning: String(card.get('fields.translate') ?? ''),
  }));
  return uniqBy(
    words.filter(({ word, meaning }) => word && meaning),
    ({ word }) => wordKey(word)
  ).slice(0, MAX_WORDS);
};

const writeToday = async (
  userId: string,
  day: string
): Promise<DailyStoryRow | null> => {
  const words = await storyWords(userId);
  if (words.length < MIN_WORDS) return null;

  const partner = await Partner.findOne({ user_id: userId });
  const hero_id = partner?.pokemon_id ?? null;
  const sentences = await writeStory(heroName(hero_id), words);
  return DailyStory.findOneAndUpdate(
    { user_id: userId },
    {
      $set: {
        day,
        hero_id,
        sentences,
        model: STORY_MODEL,
        prompt_version: PROMPT_VERSION,
      },
    },
    { upsert: true, new: true }
  ).lean();
};

// The stories being written, by learner: a second tab or a reload waits for the
// same one, and it is saved even when nobody waits any more.
const writing = new Map<string, Promise<DailyStoryRow | null>>();

const writeOnce = (userId: string, day: string) => {
  const started =
    writing.get(userId) ??
    writeToday(userId, day).finally(() => writing.delete(userId));
  writing.set(userId, started);
  return started;
};

// The learner's story of today, written now when there is none yet. Undefined
// when they have fewer than three words. The cards are read each time: a part
// whose card is gone is plain text, and an edited card comes as it is now.
const todaysStory = async (
  userId: string
): Promise<TodaysStory | undefined> => {
  const day = studyDay(new Date());
  const row =
    (await DailyStory.findOne({ user_id: userId, day }).lean()) ??
    (await writeOnce(userId, day));
  if (!row) return undefined;

  const ids = row.sentences.flatMap(({ parts }) =>
    parts.flatMap((part) => part.card_id ?? [])
  );
  const cards = await Card.find({ _id: { $in: ids } });
  const live = new Set(cards.map((card) => String(card.id)));
  const hero_id = row.hero_id ?? null;
  return {
    hero: {
      ...(hero_id === null ? {} : { pokemon_id: hero_id }),
      name: heroName(hero_id),
    },
    sentences: row.sentences.map(({ parts, translate }) => ({
      parts: parts.map(({ text, card_id }) =>
        card_id && live.has(card_id) ? { text, card_id } : { text }
      ),
      translate,
    })),
    cards,
  };
};

export { todaysStory };
