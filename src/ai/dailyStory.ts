// The story of the day (SPEC-daily-story.md): one AI request writes a short
// story about a Pokémon with some of a learner's words.
import { intersection, maxBy, partition } from 'lodash';
import { AppError } from '../utils/appError';
import { normalText, wordKey } from '../utils/normalText';
import {
  ended,
  hasShortForm,
  hasStray,
  isPieceOfWord,
  isTheWord,
  reachesTheEnd,
} from './cardText';
import { chatCompletion } from './client';

// Only the word and its meaning leave the server, with the hero's name.
export interface StoryWord {
  card_id: string;
  word: string;
  meaning: string;
}

export interface StoryPart {
  text: string;
  // Only on one of the learner's words, in the form of its card.
  card_id?: string;
}

export interface StorySentence {
  parts: StoryPart[];
  translate: string;
}

const MIN_SENTENCES = 6;
const MAX_SENTENCES = 8;
const MAX_SENTENCE = 200;
// With fewer of the learner's words, it is no story of theirs.
const MIN_WORDS = 3;

// Saved with each story, to tell which instructions wrote it.
const PROMPT_VERSION = 1;

// Not AI_MODEL: the stories of Gemini's Flash-Lite made no sense or used words
// with another meaning. This one took 19 to 34 seconds for each of five stories
// (2026-12-31), too slow for the other AI calls but fine once a day.
const STORY_MODEL = 'gemini-helium';
const STORY_WITHIN_MS = 90_000;

// `plan` and `chosen` are only for the AI and are not read: a story it plans
// first holds together better. The limits on the lists are here as well as in the
// text, because the AI once wrote five sentences, and once used two words.
const SCHEMA = {
  type: 'object',
  properties: {
    plan: { type: 'string' },
    chosen: { type: 'array', items: { type: 'string' }, minItems: MIN_WORDS },
    sentences: {
      type: 'array',
      minItems: MIN_SENTENCES,
      maxItems: MAX_SENTENCES,
      items: {
        type: 'object',
        properties: {
          sentence: { type: 'string' },
          translate: { type: 'string' },
        },
        required: ['sentence', 'translate'],
      },
    },
  },
  required: ['plan', 'chosen', 'sentences'],
};

const INSTRUCTIONS = [
  'You write very short stories in English for Vietnamese learners of English.',
  'The user message is JSON with the "hero", a Pokémon, and the "words" and "phrases" the learner knows, each with its "meaning" in Vietnamese.',
  'Answer with JSON only, matching the schema:',
  '- plan: first, in two or three short sentences, what the hero wants, the one small problem that stops them, and what somebody does to solve it.',
  `- chosen: the words and phrases that belong in that story, copied as they are given: four, or ${MIN_WORDS} when a fourth does not fit. Leave the others out: a word that does not fit spoils the story.`,
  `- sentences: the story of that plan in ${MIN_SENTENCES} to ${MAX_SENTENCES} sentences, in order, in the present tense, with a happy ending. It uses every word and phrase in "chosen". It is about the hero, called by name or "he", and is kind and fit for children. The reader does not see the plan, so the story itself says what the problem is before it is solved, and each sentence follows from the one before.`,
  'For each sentence:',
  '- sentence: one correct and natural English sentence of 5 to 15 words, as a native speaker would say it, with common words. Use each word and phrase only with the meaning given, and wrap it in double asterisks. A word keeps exactly the form it has in "words", not a plural or a past tense; for "carry": They want to **carry** a box. A phrase changes to fit its sentence, all of it between the asterisks. In a phrase, "sb" stands for a person, "sth" for a thing and "one\'s" for a word such as "his" or "her". These three are never in the story: write who or what it is; for "take care of sb/sth": Pikachu **takes care of** his brother. For "change one\'s mind": Pikachu **changes his mind**. For "thank sb for sth": Pikachu **thanks her for** the apple.',
  '- translate: a natural Vietnamese translation of the whole sentence, with each word in the meaning given, without asterisks. The hero is "cậu ấy" or the name in every sentence.',
].join('\n');

const refuse = (reason: string) =>
  new AppError(`The AI's story ${reason}.`, 502);

const textIn = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

// The word a marked part stands for. Phrases can share a word: "look for it"
// is a form of "look after" too, so the one with the most in common wins.
const wordOf = (part: string, words: StoryWord[]): StoryWord | undefined =>
  maxBy(
    words.filter(
      ({ word }) => isTheWord(part, word) && reachesTheEnd(part, word)
    ),
    ({ word }) =>
      intersection(wordKey(part).split(' '), wordKey(word).split(' ')).length
  );

// The marks a syllable's tone is written with, apart from its letters.
const TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
// Any mark on a letter, and đ, which has none of its own.
const VIETNAMESE = /[\u0300-\u036f]|đ/i;
// Too common in meanings to tell one from another.
const SMALL = ['ai', 'cái', 'cho', 'của', 'gì', 'là', 'sự', 'điều', 'đến'];

// The syllables of a Vietnamese text. "khoẻ" and "khỏe", "lí" and "lý" are two
// ways to write one syllable.
const syllables = (text: string): string[] =>
  normalText(text)
    .split(/[^\p{L}]+/u)
    .filter((syllable) => syllable && !SMALL.includes(syllable))
    .map((syllable) => {
      const letters = syllable.normalize('NFD');
      const tone = (letters.match(TONES) ?? []).join('');
      return letters.replace(TONES, '').replace(/y/g, 'i') + tone;
    });

// Whether a translation can hold the word in the meaning of its card: they share
// a syllable. The AI once wrote "a spring day" for lò xo. A meaning without
// Vietnamese letters, such as one in English, tells nothing.
const holdsMeaning = (translate: string, meaning: string): boolean => {
  const own = syllables(meaning.replace(/^\([a-z]+\)/, ''));
  return (
    !own.length ||
    !VIETNAMESE.test(meaning.normalize('NFD')) ||
    intersection(own, syllables(translate)).length > 0
  );
};

// The sentence in pieces, without its **marks**. A marked part that is not one
// of the words as its card has it, such as "borrowed" for "borrow" or a word in
// another meaning, is plain text, together with the text around it.
const partsOf = (
  sentence: string,
  translate: string,
  words: StoryWord[]
): StoryPart[] => {
  const pieces = sentence.split('**');
  if (pieces.length % 2 === 0 || pieces.some((p) => p.includes('*'))) {
    throw refuse('has a mark without its pair');
  }
  const parts: StoryPart[] = [];
  pieces.forEach((text, i) => {
    const marked = i % 2 === 1 && !isPieceOfWord(pieces[i - 1], pieces[i + 1]);
    const found = marked ? wordOf(text, words) : undefined;
    // Checked last: else a phrase that shares a word with it takes its place.
    const word =
      found && holdsMeaning(translate, found.meaning) ? found : undefined;
    const last = parts[parts.length - 1];
    if (word) parts.push({ text, card_id: word.card_id });
    else if (last && !last.card_id) last.text += text;
    else if (text) parts.push({ text });
  });
  return parts;
};

const readSentence = (item: unknown, words: StoryWord[]): StorySentence => {
  const { sentence, translate } = (item ?? {}) as Record<string, unknown>;
  const english = ended(textIn(sentence));
  const vietnamese = ended(textIn(translate).replace(/\*/g, '').trim());
  if (!english || !vietnamese) throw refuse('has an empty sentence');

  const parts = partsOf(english, vietnamese, words);
  const text = parts.map((part) => part.text).join('');
  if (text.length > MAX_SENTENCE) throw refuse('has a sentence too long');
  if ([text, vietnamese].some((t) => hasStray(t) || hasShortForm(t))) {
    throw refuse('has text a learner should not see');
  }
  return { parts, translate: vietnamese };
};

const nameKey = (text: string): string =>
  text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '');

// Whether the story calls the hero by name. The last word of the name is
// enough: "Raichu" for "Alolan Raichu".
const isAbout = (hero: string, sentences: StorySentence[]): boolean => {
  const name = nameKey(hero).split(' ').pop()!;
  return sentences.some(({ parts }) =>
    nameKey(parts.map((part) => part.text).join('')).includes(name)
  );
};

// One bad sentence refuses the whole story: with a hole in it, it makes no
// sense.
const readStory = (
  content: string,
  hero: string,
  words: StoryWord[]
): StorySentence[] => {
  let answer: Record<string, unknown> | null;
  try {
    answer = JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer.
    throw new AppError('The AI answer is not JSON.', 502);
  }
  const items = answer?.sentences;
  if (
    !Array.isArray(items) ||
    items.length < MIN_SENTENCES ||
    items.length > MAX_SENTENCES
  ) {
    throw refuse('has the wrong number of sentences');
  }
  const sentences = items.map((item) => readSentence(item, words));
  const used = new Set(
    sentences.flatMap(({ parts }) => parts.flatMap((p) => p.card_id ?? []))
  );
  if (used.size < MIN_WORDS) throw refuse('has too few of the words');
  if (!isAbout(hero, sentences)) throw refuse('is not about the hero');
  return sentences;
};

// Throws only AppErrors, with messages that never quote the answer: 503 when an
// AI_* setting is missing, 429 when the free quota is used up, 502 on any other
// failure.
const writeStory = async (
  hero: string,
  words: StoryWord[]
): Promise<StorySentence[]> => {
  // A phrase changes with its sentence and a word doesn't. In one list, the AI
  // once copied a phrase as its card has it: "needs to look after sb".
  const [phrases, single] = partition(words, ({ word }) =>
    wordKey(word).includes(' ')
  );
  const text = ({ word, meaning }: StoryWord) => ({ word, meaning });
  const content = await chatCompletion(
    [
      { role: 'system', content: INSTRUCTIONS },
      {
        role: 'user',
        content: JSON.stringify({
          hero,
          words: single.map(text),
          phrases: phrases.map(text),
        }),
      },
    ],
    'daily_story',
    SCHEMA,
    {
      model: STORY_MODEL,
      reasoning_effort: 'low',
      answer_within_ms: STORY_WITHIN_MS,
    }
  );
  return readStory(content, hero, words);
};

export { MIN_WORDS, PROMPT_VERSION, STORY_MODEL, writeStory };
