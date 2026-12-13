import { createHash } from 'crypto';
import { CardDoc } from '../models/card';
import { AppError } from '../utils/appError';
import { aiModel, chatCompletion } from './client';

export interface CardText {
  word: string;
  sentence: string;
}

export interface Explanation {
  ipa: string;
  meaning_vi: string;
  example_vi: string;
  extra_example_en: string;
  extra_example_vi: string;
}

const FIELDS: (keyof Explanation)[] = [
  'ipa',
  'meaning_vi',
  'example_vi',
  'extra_example_en',
  'extra_example_vi',
];

// Every field required: optional fields misbehave in Gemini's
// OpenAI-compatible mode.
const SCHEMA = {
  type: 'object',
  properties: {
    ipa: { type: 'string' },
    meaning_vi: { type: 'string' },
    example_vi: { type: 'string' },
    extra_example_en: { type: 'string' },
    extra_example_vi: { type: 'string' },
  },
  required: FIELDS,
};

const INSTRUCTIONS = [
  'You explain English vocabulary cards to Vietnamese learners.',
  'The user message is JSON with the card\'s "word" and its example "sentence".',
  'Answer with JSON only, matching the schema:',
  '- ipa: the pronunciation of the word in IPA, between slashes',
  '- meaning_vi: the meaning of the word in Vietnamese, as used in the sentence, in a few words',
  '- example_vi: a natural Vietnamese translation of the sentence',
  '- extra_example_en: one new short English sentence that uses the word with the same meaning',
  '- extra_example_vi: a natural Vietnamese translation of that new sentence',
].join('\n');

// Bump when INSTRUCTIONS or SCHEMA change: every card text is then explained
// again on its next request.
const PROMPT_VERSION = 1;

// Only this text ever leaves the server: the word and the example sentence,
// with the card's **emphasis** marks stripped.
const cardText = (card: CardDoc): CardText => ({
  word: String(card.get('fields.word')),
  sentence: String(card.get('fields.example.sentence')).replace(/\*\*/g, ''),
});

// Keyed by the text, not the card: two cards with the same word and sentence
// share one cached answer, and editing a card's text makes a new one.
const cacheKey = (text: CardText): string => {
  const parts = [
    text.word.toLowerCase(),
    text.sentence,
    PROMPT_VERSION,
    aiModel(),
  ];
  return createHash('sha1').update(parts.join('\n')).digest('hex');
};

const parseExplanation = (content: string): Explanation => {
  let answer: Record<string, unknown> | null;
  try {
    answer = JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer, and an answer
    // that failed the schema is never logged (SPEC.md).
    throw new AppError('The AI answer is not JSON.', 502);
  }
  const explanation = {} as Explanation;
  for (const field of FIELDS) {
    const value = answer?.[field];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new AppError(`The AI answer has no ${field}.`, 502);
    }
    explanation[field] = value.trim();
  }
  return explanation;
};

// Throws only AppErrors: 503 when an AI_* setting is missing, 429 when the
// free quota is used up, 502 on any other provider or schema failure.
const translateCard = async (text: CardText): Promise<Explanation> => {
  const content = await chatCompletion(
    [
      { role: 'system', content: INSTRUCTIONS },
      {
        role: 'user',
        content: JSON.stringify({ word: text.word, sentence: text.sentence }),
      },
    ],
    'card_explanation',
    SCHEMA
  );
  return parseExplanation(content);
};

export { PROMPT_VERSION, cacheKey, cardText, translateCard };
