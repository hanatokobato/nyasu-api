import { findLastIndex } from 'lodash';
import { wordKey } from '../utils/normalText';

// The rules for card text the AI writes, shared by card-fill (one word) and
// word-suggest (words for a deck): SPEC-card-fill.md, SPEC-word-suggest.md.

// A draft of a card's `fields`, in the card's own shape: the shape the
// create-card route takes.
export interface CardFields {
  word: string;
  translate: string;
  spelling: string;
  example: { sentence: string; translate: string };
}

// What the AI writes about one word.
export interface CardAnswer {
  word_type: string;
  ipa: string;
  meaning_vi: string;
  example_en: string;
  example_vi: string;
}

const WORD_TYPES = [
  'n',
  'v',
  'adj',
  'adv',
  'prep',
  'conj',
  'pron',
  'det',
  'interj',
  'phr',
];

// A card's word is 1 to 60 characters after trimming.
const MAX_WORD = 60;

const ANSWER_FIELDS: (keyof CardAnswer)[] = [
  'word_type',
  'ipa',
  'meaning_vi',
  'example_en',
  'example_vi',
];

const ANSWER_PROPERTIES = {
  word_type: { type: 'string', enum: WORD_TYPES },
  ipa: { type: 'string' },
  meaning_vi: { type: 'string' },
  example_en: { type: 'string' },
  example_vi: { type: 'string' },
};

// Card text reaches raw HTML on the review page, so markup is refused rather
// than left for a quick save to store.
const hasMarkup = (text: string): boolean => /[<>]/.test(text);

// Markup, or a letter of another alphabet: the AI once wrote "mạoাফ từ" for
// "mạo từ". English and Vietnamese both use Latin letters.
const STRAY = new RegExp(
  '[<>]|[^\\p{Script=Latin}\\p{Script=Common}\\p{Script=Inherited}]',
  'u'
);
const hasStray = (text: string): boolean => STRAY.test(text);

// What dictionaries write in a phrase for a person, a thing or a word such as
// "my", also as "sb/sth", "sb's" or "(sb)". The AI once left them in: "She tends
// to take sb for granted."
const SHORT_FORM = new RegExp(
  "(^|[^\\p{L}\\p{N}])(sb|smb|s\\.o|sth|smth|st|one['’]s)(?![\\p{L}\\p{N}])",
  'iu'
);
const hasShortForm = (text: string): boolean => SHORT_FORM.test(text);

// The AI sometimes leaves out the full stop at the end.
const ended = (text: string): string =>
  text === '' || /[.!?…]["'”’)]*$/.test(text) ? text : `${text}.`;

// These stand for other words in a phrase: "take sb for granted".
const PLACEHOLDERS = ['sb', 'sth', 'somebody', 'something', 'someone'];

// Also as "sb/sth" or "(sb)".
const isPlaceholder = (word: string): boolean =>
  word
    .split(/[/()]/)
    .every((part) => part === '' || PLACEHOLDERS.includes(part));

// A phrase changes with its sentence: "am fond of" for "be fond of". A part
// counts as the phrase when it is about as long and has one of its words.
const isFormOfPhrase = (part: string, phrase: string): boolean => {
  const words = wordKey(phrase).split(' ');
  const kept = words.filter((word) => !isPlaceholder(word));
  const used = wordKey(part).split(' ');
  return (
    words.length > 1 &&
    used.length >= kept.length &&
    used.length <= words.length + 2 &&
    kept.some((word) => used.includes(word))
  );
};

// Whether `part` is long enough to reach the last word of the phrase that is
// no placeholder: "him of" is not all of "remind sb of sth".
const reachesTheEnd = (part: string, phrase: string): boolean => {
  const words = wordKey(phrase).split(' ');
  const last = findLastIndex(words, (word) => !isPlaceholder(word));
  return wordKey(part).split(' ').length > last;
};

// Whether `part` is the card's word, or its phrase in another form.
const isTheWord = (part: string, word: string): boolean =>
  wordKey(part) === wordKey(word) || isFormOfPhrase(part, word);

// Whether the text next to a marked part goes on without a break, as in
// "two **pencil**s": then the part is only a piece of a word.
const isPieceOfWord = (before: string, after: string): boolean =>
  /[\p{L}\p{N}]$/u.test(before) || /^[\p{L}\p{N}]/u.test(after);

// The review page builds two quizzes from the **marks**: fillblank puts a blank
// there, and translate underlines that part. So a sentence must mark exactly
// one part, and that part must be the word, or the phrase in another form.
const marksTheWord = (sentence: string, word: string): boolean => {
  const parts = sentence.split('**');
  return (
    parts.length === 3 &&
    !parts.some((part) => part.includes('*')) &&
    isTheWord(parts[1], word)
  );
};

// Dịch nghĩa shows the word type, as in "(n) hành lý".
const typedMeaning = (type: string, meaning: string): string =>
  `(${type}) ${meaning}`;

const toCardFields = (
  word: string,
  answer: CardAnswer,
  sentence: string
): CardFields => ({
  word,
  translate: typedMeaning(answer.word_type, answer.meaning_vi),
  spelling: answer.ipa,
  example: { sentence, translate: answer.example_vi },
});

export {
  ANSWER_FIELDS,
  ANSWER_PROPERTIES,
  MAX_WORD,
  WORD_TYPES,
  ended,
  hasMarkup,
  hasShortForm,
  hasStray,
  isPieceOfWord,
  isTheWord,
  marksTheWord,
  reachesTheEnd,
  toCardFields,
  typedMeaning,
};
