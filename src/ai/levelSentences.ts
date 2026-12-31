// The sentences a word's reviews show from level 2 on (SPEC-new-sentence.md):
// one AI request writes them all, once for each word and meaning.
import { createHash } from 'crypto';
import { CardDoc } from '../models/card';
import { AppError } from '../utils/appError';
import {
  holdsWords,
  normalText,
  sentenceKey,
  wordKey,
} from '../utils/normalText';
import { hasStray, marksTheWord } from './cardText';
import { chatCompletion } from './client';

// Only this text leaves the server, and nothing about the learner.
export interface WordText {
  word: string;
  meaning: string;
  // The card's own example, without its **marks**.
  example: string;
}

export interface LevelSentence {
  sentence: string;
  translate: string;
}

// One for each level from 2 to 5. The AI is asked for more, so a bad sentence
// or two don't lose the answer.
const KEPT = 4;
const ASKED = 6;
// Longer ones are hard to read in the review's box on a phone.
const MAX_SENTENCE = 150;

// Bump when INSTRUCTIONS or SCHEMA change: every word then gets new sentences
// after its next right review.
const PROMPT_VERSION = 1;

const SCHEMA = {
  type: 'object',
  properties: {
    sentences: {
      type: 'array',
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
  required: ['sentences'],
};

const INSTRUCTIONS = [
  'You write example sentences for English vocabulary cards for Vietnamese learners.',
  'The user message is JSON with the card\'s "word", its "meaning" in Vietnamese and the "example" already on the card.',
  `Answer with JSON only, matching the schema: ${ASKED} sentences, each about a different situation and none like the example. For each one:`,
  '- sentence: one correct and natural English sentence of 5 to 12 words, as a native speaker would say it, that uses the word with that meaning, in exactly the form given in "word" and not in another form such as a plural or a past tense, with the word wrapped in double asterisks; for the word "borrow": Can I **borrow** your pen? Only a phrase may change as the grammar needs, all of it between the asterisks; for "be fond of": I **am fond of** cats. In a phrase, "sb" stands for a person, "sth" for a thing and "one\'s" for a word such as "my" or "her": always write a real one instead; for "remind sb of sth": You **remind me of my sister**. Use the word once. Every other word must be needed too: never add one such as "today", "now", "often" or "ever" only to make the sentence longer. The learner sees the sentence with the word hidden, so the other words must make clear which word is missing. Use common words around it.',
  '- translate: a natural Vietnamese translation of the whole sentence, with the word in the meaning given, without asterisks',
].join('\n');

const withoutMarks = (sentence: string): string =>
  sentence.replace(/\*\*/g, '');

const wordText = (card: CardDoc): WordText => ({
  word: String(card.get('fields.word')),
  meaning: String(card.get('fields.translate')),
  example: withoutMarks(String(card.get('fields.example.sentence'))),
});

// Keyed by the text, not the card: cards with the same word and meaning share
// their sentences, and an edit of either makes new ones. The example is left
// out, so an edit of it alone keeps them.
const sentencesKey = ({ word, meaning }: WordText): string =>
  createHash('sha1')
    .update([wordKey(word), normalText(meaning), PROMPT_VERSION].join('\n'))
    .digest('hex');

// What dictionaries write in a phrase for a person, a thing or a word such as
// "my", also as "sb/sth", "sb's" or "(sb)". The AI once left them in: "She tends
// to take sb for granted."
const SHORT_FORM = new RegExp(
  "(^|[^\\p{L}\\p{N}])(sb|smb|s\\.o|sth|smth|st|one['’]s)(?![\\p{L}\\p{N}])",
  'iu'
);

// Marks on a piece of a word, as in "two **pencil**s": the gap would leave the
// rest of the word standing.
const marksAPiece = (sentence: string): boolean => {
  const [before, , after] = sentence.split('**');
  return /[\p{L}\p{N}]$/u.test(before) || /^[\p{L}\p{N}]/u.test(after);
};

// Whether a review can show it. The gap needs the word marked once, and the
// word a second time would give the answer away.
const isGood = ({ sentence, translate }: LevelSentence, word: string) =>
  sentence !== '' &&
  translate !== '' &&
  !translate.includes('*') &&
  !hasStray(sentence + translate) &&
  marksTheWord(sentence, word) &&
  !marksAPiece(sentence) &&
  withoutMarks(sentence).length <= MAX_SENTENCE &&
  !holdsWords(sentence.replace(/\*\*.*\*\*/, ' '), word) &&
  !SHORT_FORM.test(withoutMarks(sentence)) &&
  !SHORT_FORM.test(translate);

const textIn = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

// The AI sometimes leaves out the full stop at the end.
const ended = (text: string): string =>
  text === '' || /[.!?…]["'”’)]*$/.test(text) ? text : `${text}.`;

const readSentences = (
  content: string,
  { word, example }: WordText
): LevelSentence[] => {
  let answer: Record<string, unknown> | null;
  try {
    answer = JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer.
    throw new AppError('The AI answer is not JSON.', 502);
  }
  if (!Array.isArray(answer?.sentences)) {
    throw new AppError('The AI answer does not match the schema.', 502);
  }

  const seen = new Set([sentenceKey(example)]);
  const good: LevelSentence[] = [];
  for (const item of answer!.sentences as unknown[]) {
    const { sentence, translate } = (item ?? {}) as Record<string, unknown>;
    const written = {
      sentence: ended(textIn(sentence)),
      translate: ended(textIn(translate)),
    };
    const key = sentenceKey(withoutMarks(written.sentence));
    if (seen.has(key) || !isGood(written, word)) continue;
    seen.add(key);
    good.push(written);
  }
  if (good.length < KEPT) {
    throw new AppError('The AI answer has too few good sentences.', 502);
  }
  return good.slice(0, KEPT);
};

// Always four sentences. Throws only AppErrors, with messages that never quote
// the answer: 503 when an AI_* setting is missing, 429 when the free quota is
// used up, 502 on any other failure.
const writeSentences = async (text: WordText): Promise<LevelSentence[]> => {
  const { word, meaning, example } = text;
  const content = await chatCompletion(
    [
      { role: 'system', content: INSTRUCTIONS },
      { role: 'user', content: JSON.stringify({ word, meaning, example }) },
    ],
    'level_sentences',
    SCHEMA
  );
  return readSentences(content, text);
};

export { PROMPT_VERSION, sentencesKey, wordText, writeSentences };
