import { AppError } from '../utils/appError';
import { normalText, wordKey } from '../utils/normalText';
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
  typedMeaning,
} from './cardText';
import { chatCompletion } from './client';

// What the admin typed on the Thêm thẻ form. Only this text leaves the server.
export interface FillText {
  word: string;
  sentence: string; // '' when the admin typed none
  // The suggested word's or one of `other_meanings`, as in "(v) bất đồng";
  // '' for none.
  meaning: string;
}

// The deck a new card is for (SPEC-repeated-word.md), read by the controller:
// the AI picks a meaning that fits it and that it has no card for yet.
export interface DeckContext {
  name: string;
  description: string; // '' when the deck has none
  avoidMeanings: string[];
}

// Why the typed word may not be the one to learn.
const SUGGESTION_REASONS = [
  'other_form',
  'misspelled',
  'not_english',
  'several_words',
  'unknown',
] as const;
type SuggestionReason = (typeof SUGGESTION_REASONS)[number];

// `word` is the word to use instead; several_words and unknown have none.
// `translate` is its type and meaning, as in "(v) bất đồng".
export interface WordSuggestion {
  reason: SuggestionReason;
  word?: string;
  translate?: string;
}

// At least one of `fields` and `suggestion` is there. `other_meanings` comes
// only with fields and no suggestion (SPEC-meaning-list.md): the word's other
// meanings, as in "(n) bờ sông". One of them sent back as `meaning` fills the
// card about it.
export interface CardFill {
  fields?: CardFields;
  suggestion?: WordSuggestion;
  other_meanings?: string[];
}

const MAX_SENTENCE = 300;
const MAX_MEANING = 200;
const MAX_OTHER_MEANINGS = 4;

// Every field required: optional fields misbehave in Gemini's
// OpenAI-compatible mode. The word check comes first, so the AI decides on the
// word before it writes about it.
const SCHEMA = {
  type: 'object',
  properties: {
    word_check: { type: 'string', enum: ['ok', ...SUGGESTION_REASONS] },
    proper_word: { type: 'string' },
    proper_word_type: { type: 'string', enum: WORD_TYPES },
    proper_meaning_vi: { type: 'string' },
    ...ANSWER_PROPERTIES,
    other_meanings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          word_type: ANSWER_PROPERTIES.word_type,
          meaning_vi: ANSWER_PROPERTIES.meaning_vi,
        },
        required: ['word_type', 'meaning_vi'],
      },
    },
  },
  required: [
    'word_check',
    'proper_word',
    'proper_word_type',
    'proper_meaning_vi',
    ...ANSWER_FIELDS,
    'other_meanings',
  ],
};

const INSTRUCTIONS = [
  'You fill in English vocabulary cards for Vietnamese learners.',
  'The user message is JSON with the card\'s "word" and an example "sentence", which is empty when the learner typed none. When the card is for a deck, it also has the deck\'s name ("deck"), its "description" and "avoid_meanings": the meanings that deck already has cards for.',
  'First check the word as typed, for "word_check" and "proper_word":',
  '- ok: an English word or phrase as a dictionary lists it. British and American spellings, names, brands, short forms such as TV, informal words, and phrases with "sb" or "sth" are ok. So is a form with a meaning or an entry of its own, such as customs, glasses, news or better, and an "-ing" or "-ed" word that is used as an adjective, such as dissenting, interesting or tired.',
  '- other_form: a plural, a verb form or another form of a dictionary word, or a word with something added, such as "to", "a", "(n)" or a full stop. proper_word is the dictionary form: excuse for "excuses", "an excuse" and "excuse (n)"; borrow for "to borrow".',
  '- misspelled: not an English word, but clearly meant to be one. proper_word is that word.',
  '- not_english: a word of another language, such as Vietnamese. proper_word is the English word for it that fits the deck best.',
  '- several_words: separate words that each need a card, such as "excuse, reason", and not one phrase.',
  '- unknown: none of these, such as random letters.',
  'For ok, several_words and unknown, proper_word is the word as typed, proper_word_type is n and proper_meaning_vi is "-". Otherwise, proper_word_type is the part of speech of proper_word that is closest to the word as typed, and proper_meaning_vi is its meaning in Vietnamese, in a few words, without the part of speech.',
  'For misspelled, not_english, several_words and unknown, the other fields are not used: answer n for word_type, an empty list for other_meanings and "-" for the rest. For ok and other_form, write them about the word as typed.',
  'Choose one meaning of the word. When the message has a "meaning", with the part of speech in brackets, the learner chose it: use that part of speech and that meaning. Otherwise, when the sentence is not empty, choose the meaning the word has in that sentence. When it is empty, choose the most common meaning that fits the deck and is not in "avoid_meanings"; if there is none, choose the most common meaning.',
  'Answer with JSON only, matching the schema:',
  '- word_type: the part of speech of the word in the meaning you chose: n, v, adj, adv, prep, conj, pron, det, interj, or phr for a phrase of several words',
  '- ipa: the pronunciation of the word in IPA, between slashes',
  '- meaning_vi: that meaning in Vietnamese, in a few words, without the part of speech',
  '- example_en: when the sentence is empty, one new short English sentence that uses the word with that meaning, in exactly the form given and not in another form such as a plural or a past tense, with the word wrapped in double asterisks; for the word "borrow": Can I **borrow** your pen? Only a phrase may change as the grammar needs; for "be fond of": I **am fond of** cats. Otherwise, the sentence unchanged.',
  '- example_vi: a natural Vietnamese translation of example_en, without asterisks',
  `- other_meanings: the other meanings of the word as typed that a learner is likely to meet, the most common first, at most ${MAX_OTHER_MEANINGS}, each with its word_type and its meaning_vi, written as above. Leave out the meaning you chose and the same meaning in other words, the meanings in "avoid_meanings", and rare or technical meanings. An empty list when there are none, or when the sentence is not empty.`,
].join('\n');

// Throws AppError 400 on a blank or too-long word, or a too-long sentence or
// meaning, so the AI is never called with them.
const fillText = (body: unknown): FillText => {
  const { word, sentence, meaning } = (body ?? {}) as Record<string, unknown>;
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
  if (meaning != null && typeof meaning !== 'string') {
    throw new AppError('The meaning must be text.', 400);
  }
  const chosenMeaning = typeof meaning === 'string' ? meaning.trim() : '';
  if (chosenMeaning.length > MAX_MEANING) {
    throw new AppError(
      `The meaning must be at most ${MAX_MEANING} characters.`,
      400
    );
  }
  return {
    word: typedWord,
    sentence: typedSentence,
    meaning: chosenMeaning,
  };
};

type RawAnswer = Record<string, unknown> | null;

const parseJson = (content: string): RawAnswer => {
  try {
    return JSON.parse(content);
  } catch {
    // Not the parser's own message: it can quote the answer, and an answer
    // that failed the schema is never logged (SPEC.md).
    throw new AppError('The AI answer is not JSON.', 502);
  }
};

// A type and meaning as the form shows them, or undefined when they can't be.
const shownMeaning = (type: unknown, meaning: unknown): string | undefined => {
  if (typeof type !== 'string' || !WORD_TYPES.includes(type)) return undefined;
  if (typeof meaning !== 'string' || meaning.trim() === '') return undefined;
  const translate = typedMeaning(type, meaning.trim());
  return hasMarkup(meaning) || translate.length > MAX_MEANING
    ? undefined
    : translate;
};

// The AI's other meanings that can be shown, without the ones in `taken`: a
// meaning there may have no word type, as on a card typed by hand. Never
// throws: a fill is worth having without its list.
const otherMeanings = (answer: RawAnswer, taken: string[]): string[] => {
  const items = answer?.other_meanings;
  if (!Array.isArray(items)) return [];
  const seen = new Set(taken.map(normalText));
  const kept: string[] = [];
  for (const item of items) {
    const shown = shownMeaning(item?.word_type, item?.meaning_vi);
    if (!shown) continue;
    if (seen.has(normalText(shown)) || seen.has(normalText(item.meaning_vi)))
      continue;
    seen.add(normalText(shown));
    kept.push(shown);
  }
  return kept.slice(0, MAX_OTHER_MEANINGS);
};

// A form keeps its word's type: excuses and excuse are both nouns. A word of
// another type is one of its own, such as dissenting (adj) from dissent (v).
// "an excuse" is phr, whatever type excuse has.
const isOwnWord = (answer: RawAnswer): boolean => {
  const { word_type: type, proper_word_type: properType } = answer ?? {};
  return (
    [type, properType].every((t) => WORD_TYPES.includes(String(t))) &&
    type !== 'phr' &&
    type !== properType
  );
};

// Undefined when the typed word is the one to learn.
const suggestionFrom = (
  answer: RawAnswer,
  { word: typedWord, meaning }: FillText
): WordSuggestion | undefined => {
  const wordCheck = answer?.word_check;
  if (wordCheck === 'ok') return undefined;
  const reason = SUGGESTION_REASONS.find((known) => known === wordCheck);
  if (!reason) throw new AppError('The AI answer has no word_check.', 502);
  if (reason === 'several_words' || reason === 'unknown') return { reason };

  const proper = answer?.proper_word;
  const word = typeof proper === 'string' ? proper.trim() : '';
  if (word === '' || word.length > MAX_WORD || hasMarkup(word)) {
    throw new AppError('The AI answer has no usable proper_word.', 502);
  }
  if (wordKey(word) === wordKey(typedWord)) return undefined;
  if (reason === 'other_form' && isOwnWord(answer)) return undefined;
  // A form means what its word means, so a chosen meaning goes with both: the
  // live model gave pupil (n) học sinh for "pupils" with (n) đồng tử chosen
  // (2026-12-30). The suggestion helps without its type and meaning.
  const translate =
    (reason === 'other_form' && meaning) ||
    shownMeaning(answer?.proper_word_type, answer?.proper_meaning_vi);
  return translate ? { reason, word, translate } : { reason, word };
};

const parseAnswer = (answer: RawAnswer): CardAnswer => {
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

const fieldsFrom = (text: FillText, raw: RawAnswer): CardFields => {
  const answer = parseAnswer(raw);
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

// Throws only AppErrors: 503 when an AI_* setting is missing, 429 when the
// free quota is used up, 502 on any other provider or schema failure. Without
// a deck, the message is the typed text alone, as before this part.
const fillCard = async (
  text: FillText,
  deck?: DeckContext
): Promise<CardFill> => {
  const typed = {
    word: text.word,
    sentence: text.sentence.replace(/\*\*/g, ''),
    ...(text.meaning ? { meaning: text.meaning } : {}),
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
                // A typed sentence or a chosen meaning decides on its own: the
                // list pulled the live model away from it (2026-12-20).
                avoid_meanings:
                  text.sentence || text.meaning ? [] : deck.avoidMeanings,
              }
            : typed
        ),
      },
    ],
    'card_fill',
    SCHEMA
  );
  const answer = parseJson(content);
  const suggestion = suggestionFrom(answer, text);
  if (suggestion && suggestion.reason !== 'other_form') return { suggestion };
  let fields: CardFields;
  try {
    fields = fieldsFrom(text, answer);
  } catch (e) {
    // For "to borrow" the example marks "borrow": the suggestion still helps.
    if (suggestion) return { suggestion };
    throw e;
  }
  // A typed sentence decides the meaning, so there is nothing to choose.
  const others = text.sentence
    ? []
    : otherMeanings(answer, [
        fields.translate,
        text.meaning,
        ...(deck?.avoidMeanings ?? []),
      ]);
  return {
    fields,
    ...(suggestion && { suggestion }),
    ...(others.length > 0 && { other_meanings: others }),
  };
};

export { fillCard, fillText };
