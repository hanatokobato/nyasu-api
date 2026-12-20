import mongoose from 'mongoose';
import { Card } from '../models/card';
import { Deck } from '../models/deck';
import { normalText } from './normalText';

// A card that already has a word (SPEC-repeated-word.md): its deck's name and
// its meaning as saved.
export interface SameWordCard {
  id: string;
  deck_id: string;
  deck_name: string;
  translate: string;
}

interface CardWord {
  _id: unknown;
  deck_id?: unknown;
  fields?: { word?: unknown; translate?: unknown };
}

// Every card whose word matches `word` by normalText, in a deck that still
// exists, newest first. Words are compared in code, as the suggestion route
// does, so no pattern is ever built from what the admin typed. At this app's
// size, reading every card's word is fast.
const findSameWordCards = async (word: string): Promise<SameWordCard[]> => {
  const wanted = normalText(word);
  const cards = (
    await Card.find({}, { deck_id: 1, 'fields.word': 1, 'fields.translate': 1 })
      .sort({ _id: -1 })
      .lean<CardWord[]>()
  ).filter(
    (card) =>
      typeof card.fields?.word === 'string' &&
      normalText(card.fields.word) === wanted
  );
  if (cards.length === 0) return [];

  // Deleting a deck leaves its cards behind, and no deck page leads to them.
  const deckIds = cards
    .map((card) => card.deck_id)
    .filter((id) => mongoose.isValidObjectId(id));
  const decks = await Deck.find({ _id: { $in: deckIds } }, { name: 1 }).lean<
    { _id: unknown; name: string }[]
  >();
  const names = new Map(decks.map((deck) => [String(deck._id), deck.name]));

  return cards.flatMap((card) => {
    const deckName = names.get(String(card.deck_id));
    if (deckName === undefined) return [];
    const translate = card.fields?.translate;
    return [
      {
        id: String(card._id),
        deck_id: String(card.deck_id),
        deck_name: deckName,
        translate: typeof translate === 'string' ? translate.trim() : '',
      },
    ];
  });
};

export { findSameWordCards };
