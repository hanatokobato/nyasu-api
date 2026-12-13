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

// What the admin sent with a press. Only this text and the deck's name,
// description and words leave the server (SPEC-word-suggest.md).
export interface SuggestionInput {
  hint: string; // '' when the admin typed none
  exclude: string[]; // the words already shown on the page
}

// The deck as the AI sees it.
interface DeckText {
  name: string;
  description?: string | null;
}

interface Suggestion extends CardAnswer {
  word: string;
}

const MAX_HINT = 100;
const MAX_EXCLUDE = 200;
// Asks for 15 so that 10 are left after the checks drop some.
const ASKED = 15;
const KEPT = 10;
// The newest deck words the AI is sent; the checks use every one of them.
const MAX_AVOID = 3000;

const SUGGESTION_FIELDS: (keyof Suggestion)[] = ['word', ...ANSWER_FIELDS];

// Every field required: optional fields misbehave in Gemini's
// OpenAI-compatible mode.
const SCHEMA = {
  type: 'object',
  properties: {
    words: {
      type: 'array',
      items: {
        type: 'object',
        properties: { word: { type: 'string' }, ...ANSWER_PROPERTIES },
        required: SUGGESTION_FIELDS,
      },
    },
  },
  required: ['words'],
};

const INSTRUCTIONS = [
  "You suggest English words for a Vietnamese learner's deck of vocabulary cards.",
  'The user message is JSON with the deck\'s name ("deck"), its "description", the learner\'s "request", which is empty when there is none, and the words to "avoid".',
  `Suggest ${ASKED} different English words or short phrases that fit the deck and the request and are worth learning. Never suggest a word in "avoid", in any form.`,
  'Answer with JSON only, matching the schema. For each word:',
  '- word: the word in its dictionary form, in lower case unless it is a name',
  '- word_type: its part of speech in the sense that fits the deck: n, v, adj, adv, prep, conj, pron, det, interj, or phr for a phrase of several words',
  '- ipa: its pronunciation in IPA, between slashes',
  '- meaning_vi: its meaning in Vietnamese in that sense, in a few words, without the part of speech',
  '- example_en: one new short English sentence that uses the word in that sense, in exactly the form given in "word" and not in another form such as a plural or a past tense, with the word wrapped in double asterisks; for the word "borrow": Can I **borrow** your pen?',
  '- example_vi: a natural Vietnamese translation of example_en, without asterisks',
].join('\n');

// Throws AppError 400 on a request that is too long or not text, or a bad
// exclude list, so the AI is never called with them.
const suggestionInput = (body: unknown): SuggestionInput => {
  const { hint, exclude } = (body ?? {}) as Record<string, unknown>;
  if (hint != null && typeof hint !== 'string') {
    throw new AppError('The request must be text.', 400);
  }
  const typedHint = typeof hint === 'string' ? hint.trim() : '';
  if (typedHint.length > MAX_HINT) {
    throw new AppError(
      `The request must be at most ${MAX_HINT} characters.`,
      400
    );
  }
  const shown = exclude ?? [];
  if (
    !Array.isArray(shown) ||
    shown.length > MAX_EXCLUDE ||
    shown.some((word) => typeof word !== 'string' || word.length > MAX_WORD)
  ) {
    throw new AppError(
      `exclude must be a list of at most ${MAX_EXCLUDE} words of at most ${MAX_WORD} characters.`,
      400
    );
  }
  return { hint: typedHint, exclude: shown as string[] };
};

// A word as the checks compare it: trimmed, capitals aside.
const normal = (word: string): string => word.trim().toLowerCase();

// The answer's list of suggestions, each still to be checked.
const parseWords = (content: string): unknown[] => {
  let answer: Record<string, unknown> | null;
  try {
    answer = JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer, and an answer
    // that failed the schema is never logged (SPEC.md).
    throw new AppError('The AI answer is not JSON.', 502);
  }
  const words = answer?.words;
  if (!Array.isArray(words)) {
    throw new AppError('The AI answer has no words list.', 502);
  }
  return words;
};

// The suggestion with its text trimmed, or undefined when a field is empty,
// not text or holds markup, the word type is off the list, the word is too
// long, or the sentence doesn't mark the word once, as given.
const checkedSuggestion = (item: unknown): Suggestion | undefined => {
  const fields = (item ?? {}) as Record<string, unknown>;
  const checked = {} as Suggestion;
  for (const field of SUGGESTION_FIELDS) {
    const value = fields[field];
    if (typeof value !== 'string' || value.trim() === '' || hasMarkup(value)) {
      return undefined;
    }
    checked[field] = value.trim();
  }
  if (
    !WORD_TYPES.includes(checked.word_type) ||
    checked.word.length > MAX_WORD ||
    !marksTheWord(checked.example_en, checked.word)
  ) {
    return undefined;
  }
  return checked;
};

// `deckWords` is every card's word, newest first. Throws only AppErrors: 503
// when an AI_* setting is missing, 429 when the free quota is used up, 502 on
// any other provider failure or an answer that isn't JSON or has no words
// list. A suggestion that fails a check is dropped, and the rest still come
// back: at most 10, possibly none.
const suggestWords = async (
  deck: DeckText,
  input: SuggestionInput,
  deckWords: string[]
): Promise<CardFields[]> => {
  const known = [...new Set(deckWords.map(normal).filter(Boolean))];
  const shown = input.exclude.map(normal).filter(Boolean);
  const content = await chatCompletion(
    [
      { role: 'system', content: INSTRUCTIONS },
      {
        role: 'user',
        content: JSON.stringify({
          deck: deck.name,
          description: (deck.description ?? '').trim(),
          request: input.hint,
          avoid: [...new Set([...known.slice(0, MAX_AVOID), ...shown])],
        }),
      },
    ],
    'word_suggestions',
    SCHEMA
  );

  // Every deck word counts here, not only the ones the AI was sent.
  const taken = new Set([...known, ...shown]);
  const suggestions: CardFields[] = [];
  for (const item of parseWords(content)) {
    const suggestion = checkedSuggestion(item);
    if (!suggestion || taken.has(normal(suggestion.word))) continue;
    taken.add(normal(suggestion.word));
    suggestions.push(
      toCardFields(suggestion.word, suggestion, suggestion.example_en)
    );
    if (suggestions.length === KEPT) break;
  }
  return suggestions;
};

export { suggestWords, suggestionInput };
