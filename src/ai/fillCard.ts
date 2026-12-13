import { AppError } from '../utils/appError';
import {
  ANSWER_FIELDS,
  ANSWER_PROPERTIES,
  CardAnswer,
  CardFields,
  MAX_WORD,
  WORD_TYPES,
  hasMarkup,
  marksTheWord,
  toCardFields,
} from './cardText';
import { chatCompletion } from './client';

// What the admin typed on the Thêm thẻ form. Only this text leaves the server.
export interface FillText {
  word: string;
  sentence: string; // '' when the admin typed none
}

const MAX_SENTENCE = 300;

// Every field required: optional fields misbehave in Gemini's
// OpenAI-compatible mode.
const SCHEMA = {
  type: 'object',
  properties: ANSWER_PROPERTIES,
  required: ANSWER_FIELDS,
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

const parseAnswer = (content: string): CardAnswer => {
  let answer: Record<string, unknown> | null;
  try {
    answer = JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer, and an answer
    // that failed the schema is never logged (SPEC.md).
    throw new AppError('The AI answer is not JSON.', 502);
  }
  const parsed = {} as CardAnswer;
  for (const field of ANSWER_FIELDS) {
    const value = answer?.[field];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new AppError(`The AI answer has no ${field}.`, 502);
    }
    if (hasMarkup(value)) {
      throw new AppError(`The AI answer has markup in ${field}.`, 502);
    }
    parsed[field] = value.trim();
  }
  if (!WORD_TYPES.includes(parsed.word_type)) {
    throw new AppError('The AI answer has an unknown word_type.', 502);
  }
  return parsed;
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
  // The admin's own sentence wins over whatever the AI sent back.
  return toCardFields(text.word, answer, text.sentence || answer.example_en);
};

export { fillCard, fillText };
