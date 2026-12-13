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

// The review page builds two quizzes from the **marks**: fillblank puts a blank
// there, and translate puts the card's word there. So a sentence must mark
// exactly one part, and that part must be the word, capitals aside.
const marksTheWord = (sentence: string, word: string): boolean => {
  const parts = sentence.split('**');
  return (
    parts.length === 3 &&
    !parts.some((part) => part.includes('*')) &&
    parts[1].toLowerCase() === word.toLowerCase()
  );
};

// Dịch nghĩa shows the word type, as in "(n) hành lý".
const toCardFields = (
  word: string,
  answer: CardAnswer,
  sentence: string
): CardFields => ({
  word,
  translate: `(${answer.word_type}) ${answer.meaning_vi}`,
  spelling: answer.ipa,
  example: { sentence, translate: answer.example_vi },
});

export {
  ANSWER_FIELDS,
  ANSWER_PROPERTIES,
  MAX_WORD,
  WORD_TYPES,
  hasMarkup,
  marksTheWord,
  toCardFields,
};
