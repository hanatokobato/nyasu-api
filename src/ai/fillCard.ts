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

// The deck a new card is for (SPEC-repeated-word.md), read by the controller:
// the AI picks a meaning that fits it and that it has no card for yet.
export interface DeckContext {
  name: string;
  description: string; // '' when the deck has none
  avoidMeanings: string[];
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
  'The user message is JSON with the card\'s "word" and an example "sentence", which is empty when the learner typed none. When the card is for a deck, it also has the deck\'s name ("deck"), its "description" and "avoid_meanings": the meanings that deck already has cards for.',
  'Choose one meaning of the word. When the sentence is not empty, choose the meaning the word has in that sentence. When it is empty, choose the most common meaning that fits the deck and is not in "avoid_meanings"; if there is none, choose the most common meaning.',
  'Answer with JSON only, matching the schema:',
  '- word_type: the part of speech of the word in the meaning you chose: n, v, adj, adv, prep, conj, pron, det, interj, or phr for a phrase of several words',
  '- ipa: the pronunciation of the word in IPA, between slashes',
  '- meaning_vi: that meaning in Vietnamese, in a few words, without the part of speech',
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
// free quota is used up, 502 on any other provider or schema failure. Without
// a deck, the message is the typed text alone, as before this part.
const fillCard = async (
  text: FillText,
  deck?: DeckContext
): Promise<CardFields> => {
  const typed = {
    word: text.word,
    sentence: text.sentence.replace(/\*\*/g, ''),
  };
  const content = await chatCompletion(
    [
      { role: 'system', content: INSTRUCTIONS },
      {
        role: 'user',
        content: JSON.stringify(
          deck
            ? {
                ...typed,
                deck: deck.name,
                description: deck.description,
                // A typed sentence decides the meaning on its own: the list
                // pulled the live model away from it (2026-12-20).
                avoid_meanings: text.sentence ? [] : deck.avoidMeanings,
              }
            : typed
        ),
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
