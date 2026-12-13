import { AppError } from '../utils/appError';
import { chatCompletion } from './client';

// What the admin typed on the Thêm thẻ form. Only this text leaves the server.
export interface FillText {
  word: string;
  sentence: string; // '' when the admin typed none
}

// A draft of a card's `fields`, in the card's own shape (SPEC-card-fill.md).
export interface CardFields {
  word: string;
  translate: string;
  spelling: string;
  example: { sentence: string; translate: string };
}

interface Answer {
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

const MAX_WORD = 60;
const MAX_SENTENCE = 300;

const FIELDS: (keyof Answer)[] = [
  'word_type',
  'ipa',
  'meaning_vi',
  'example_en',
  'example_vi',
];

// Every field required: optional fields misbehave in Gemini's
// OpenAI-compatible mode.
const SCHEMA = {
  type: 'object',
  properties: {
    word_type: { type: 'string', enum: WORD_TYPES },
    ipa: { type: 'string' },
    meaning_vi: { type: 'string' },
    example_en: { type: 'string' },
    example_vi: { type: 'string' },
  },
  required: FIELDS,
};

const INSTRUCTIONS = [
  'You fill in English vocabulary cards for Vietnamese learners.',
  'The user message is JSON with the card\'s "word" and an example "sentence", which is empty when the learner typed none.',
  'Answer with JSON only, matching the schema:',
  '- word_type: the part of speech of the word as the sentence uses it, or its most common one when the sentence is empty: n, v, adj, adv, prep, conj, pron, det, interj, or phr for a phrase of several words',
  '- ipa: the pronunciation of the word in IPA, between slashes',
  '- meaning_vi: the meaning of the word in Vietnamese for that part of speech, in a few words, without the part of speech',
  '- example_en: when the sentence is empty, one new short English sentence that uses the word with that meaning, in exactly the form given and not in another form such as a plural or a past tense, with the word wrapped in double asterisks; for the word "borrow": Can I **borrow** your pen? Otherwise, the sentence unchanged.',
  '- example_vi: a natural Vietnamese translation of example_en, without asterisks',
].join('\n');

// Throws AppError 400 on a blank or too-long word, or a too-long sentence, so
// the AI is never called with them.
const fillText = (body: unknown): FillText => {
  const { word, sentence } = (body ?? {}) as Record<string, unknown>;
  const typedWord = typeof word === 'string' ? word.trim() : '';
  if (typedWord === '' || typedWord.length > MAX_WORD) {
    throw new AppError(`The word must be 1 to ${MAX_WORD} characters.`, 400);
  }
  if (sentence != null && typeof sentence !== 'string') {
    throw new AppError('The sentence must be text.', 400);
  }
  const typedSentence = typeof sentence === 'string' ? sentence.trim() : '';
  if (typedSentence.length > MAX_SENTENCE) {
    throw new AppError(
      `The sentence must be at most ${MAX_SENTENCE} characters.`,
      400
    );
  }
  return { word: typedWord, sentence: typedSentence };
};

const parseAnswer = (content: string): Answer => {
  let answer: Record<string, unknown> | null;
  try {
    answer = JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer, and an answer
    // that failed the schema is never logged (SPEC.md).
    throw new AppError('The AI answer is not JSON.', 502);
  }
  const parsed = {} as Answer;
  for (const field of FIELDS) {
    const value = answer?.[field];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new AppError(`The AI answer has no ${field}.`, 502);
    }
    // Card text reaches raw HTML on the review page, so markup is refused
    // rather than left for a quick Lưu to store.
    if (/[<>]/.test(value)) {
      throw new AppError(`The AI answer has markup in ${field}.`, 502);
    }
    parsed[field] = value.trim();
  }
  if (!WORD_TYPES.includes(parsed.word_type)) {
    throw new AppError('The AI answer has an unknown word_type.', 502);
  }
  return parsed;
};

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

// Throws only AppErrors: 503 when an AI_* setting is missing, 429 when the
// free quota is used up, 502 on any other provider or schema failure.
const fillCard = async (text: FillText): Promise<CardFields> => {
  const content = await chatCompletion(
    [
      { role: 'system', content: INSTRUCTIONS },
      {
        role: 'user',
        content: JSON.stringify({
          word: text.word,
          sentence: text.sentence.replace(/\*\*/g, ''),
        }),
      },
    ],
    'card_fill',
    SCHEMA
  );
  const answer = parseAnswer(content);
  // Only a sentence the AI wrote is checked: the admin's own stays as typed.
  if (!text.sentence && !marksTheWord(answer.example_en, text.word)) {
    throw new AppError(
      'The AI answer does not mark the word in example_en.',
      502
    );
  }
  return {
    word: text.word,
    translate: `(${answer.word_type}) ${answer.meaning_vi}`,
    spelling: answer.ipa,
    example: {
      // The admin's own sentence wins over whatever the AI sent back.
      sentence: text.sentence || answer.example_en,
      translate: answer.example_vi,
    },
  };
};

export { fillCard, fillText };
