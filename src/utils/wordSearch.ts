import { Card } from '../models/card';
import { Deck } from '../models/deck';
import { LETTER_GROUPS, escapeRegExp } from './nameSearch';
import { normalText } from './normalText';

const MAX_SEARCH = 100;
const MAX_FOUND = 50;

export interface FoundCard {
  id: string;
  deck_id: string;
  deck_name: string;
  word: string;
  translate: string;
}

interface SavedCard {
  _id: unknown;
  deck_id?: unknown;
  fields?: { word?: unknown; translate?: unknown };
}

// A phone types ’ where a keyboard types '.
const plainText = (value: unknown) => normalText(value).replace(/[‘’]/g, "'");

const TONES = '\u0300\u0301\u0303\u0309\u0323';
const TONE_ON_FIRST = new RegExp(
  `(o)([${TONES}])([ae])|(u)([${TONES}])(y)`,
  'g'
);
// Only at the end of a syllable: "hoàn" has no other spelling.
const TONE_ON_SECOND = new RegExp(
  `(?:(o)([ae])([${TONES}])|(u)(y)([${TONES}]))(?![\\p{L}\\p{M}])`,
  'gu'
);

// "hoà" and "hòa" are one word in two spellings. A saved text is compared in
// both, so that a part of a word typed in either one is found.
const spellings = (value: unknown): string[] => {
  const marks = plainText(value).normalize('NFD');
  return [TONE_ON_FIRST, TONE_ON_SECOND].map((tone) =>
    marks.replace(tone, '$1$4$3$6$2$5').normalize('NFC')
  );
};

// A plain letter stands for all its accented forms, an accented one only for
// itself.
const pattern = (text: string) =>
  [...text]
    .map((char) => {
      const group = LETTER_GROUPS.find((letters) => letters[0] === char);
      return group ? `[${group}]` : escapeRegExp(char);
    })
    .join('');

// How well a card matches the typed text, 1 the best; undefined when it
// doesn't. The word and the meaning come in both spellings.
const ranker = (text: string) => {
  const typed = plainText(text);
  const start = new RegExp(`^${pattern(typed)}`);
  const words = typed.split(' ').map((word) => ({
    part: new RegExp(pattern(word)),
    whole: new RegExp(`^${pattern(word)}$`),
  }));
  const isIn = (regExp: RegExp, texts: string[]) =>
    texts.some((saved) => regExp.test(saved));

  return (word: string[], meaning: string[]): number | undefined => {
    if (!words.every(({ part }) => isIn(part, word) || isIn(part, meaning)))
      return undefined;
    // The exact word starts with the text too, and sorts first in its group.
    if (isIn(start, word)) return 1;
    if (words.every(({ part }) => isIn(part, word))) return 2;
    // Not \b, which doesn't know Vietnamese letters.
    const meaningWords = meaning.flatMap((m) => m.split(/[^\p{L}\p{N}]+/u));
    return words.every(({ whole }) => isIn(whole, meaningWords)) ? 3 : 4;
  };
};

// The cards with the text in their word or meaning, best match first. They are
// compared in code, as findSameWordCards does: at this app's size, reading
// every card is fast.
const findCards = async (
  text: string
): Promise<{ cards: FoundCard[]; total: number }> => {
  const [decks, saved] = await Promise.all([
    Deck.find({}, { name: 1 }).lean<{ _id: unknown; name: string }[]>(),
    Card.find({}, { deck_id: 1, 'fields.word': 1, 'fields.translate': 1 }).lean<
      SavedCard[]
    >(),
  ]);
  const deckNames = new Map(decks.map((deck) => [String(deck._id), deck.name]));
  const rankOf = ranker(text);

  const found = saved.flatMap(({ _id, deck_id, fields }) => {
    const deckId = String(deck_id);
    // Deleting a deck leaves its cards behind, and no deck page leads to them.
    const deckName = deckNames.get(deckId);
    // Cards from before 2023-07 have no fields.
    if (deckName === undefined || typeof fields?.word !== 'string') return [];
    const translate =
      typeof fields.translate === 'string' ? fields.translate.trim() : '';
    const rank = rankOf(spellings(fields.word), spellings(translate));
    if (rank === undefined) return [];
    const card: FoundCard = {
      id: String(_id),
      deck_id: deckId,
      deck_name: deckName,
      word: fields.word,
      translate,
    };
    return [{ rank, card }];
  });
  found.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.card.word.localeCompare(b.card.word, 'en') ||
      a.card.deck_name.localeCompare(b.card.deck_name, 'vi') ||
      a.card.id.localeCompare(b.card.id)
  );

  return {
    cards: found.slice(0, MAX_FOUND).map(({ card }) => card),
    total: found.length,
  };
};

export { findCards, MAX_SEARCH };
