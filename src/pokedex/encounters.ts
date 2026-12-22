import { Types } from 'mongoose';
import { Card } from '../models/card';
import { Deck } from '../models/deck';
import { Encounter, EncounterDoc } from '../models/encounter';
import { Learning, liveLearningsFilter } from '../models/learning';
import { currentStreak, studyDay } from '../models/studyStreak';
import { pickPokemon, rollShiny } from './pick';
import { POKEDEX_SIZE, speciesName } from './pokemon';
import { readPokedex } from './slots';

type DeckCount = { _id: Types.ObjectId; count: number };

// A due review, or a new word in a deck the decks page offers: an existing
// deck with more cards than the learner's learnings in it, the page's own
// test. Its learning page then has a card to offer, and a card the page
// hides (it still counts learnings that older card deletes left behind)
// never brings a Pokémon the learner can't catch.
export const somethingToStudy = async (userId: string, now: Date) => {
  const live = await liveLearningsFilter(userId);
  if (await Learning.exists({ ...live, next_review_at: { $lte: now } })) {
    return true;
  }

  const deckIds = await Deck.distinct('_id');
  const perDeck = { $group: { _id: '$deck_id', count: { $sum: 1 } } };
  const [cards, learnings] = await Promise.all([
    Card.aggregate<DeckCount>([
      { $match: { deck_id: { $in: deckIds } } },
      perDeck,
    ]),
    Learning.aggregate<DeckCount>([
      {
        $match: {
          user_id: new Types.ObjectId(userId),
          deck_id: { $in: deckIds },
        },
      },
      perDeck,
    ]),
  ]);
  const learned = new Map(learnings.map((d) => [String(d._id), d.count]));
  return cards.some((d) => d.count > (learned.get(String(d._id)) ?? 0));
};

// justStudied: the call comes from a study save, so the day has study in it
// even when nothing is left now.
export const todayEncounter = async (
  userId: string,
  now: Date,
  { justStudied = false }: { justStudied?: boolean } = {}
): Promise<EncounterDoc | 'rest' | 'complete'> => {
  const day = studyDay(now);
  // Checked first: the day of the 151st catch still shows that catch.
  const today = await Encounter.findOne({ user_id: userId, day });
  if (today) return today;

  const caught = new Set((await readPokedex(userId)).keys());
  if (caught.size >= POKEDEX_SIZE) return 'complete';
  if (!justStudied && !(await somethingToStudy(userId, now))) return 'rest';

  const { streakDays, studiedToday } = await currentStreak(userId, now);
  const reach = studiedToday ? streakDays : streakDays + 1;
  const pokemonId = pickPokemon(caught, reach);
  if (pokemonId === null) return 'complete';

  try {
    return await Encounter.findOneAndUpdate(
      { user_id: userId, day },
      {
        $setOnInsert: {
          pokemon_id: pokemonId,
          caught_at: null,
          shiny: rollShiny(),
        },
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    // Another request created today's encounter at the same moment; its pick
    // stands.
    if ((err as { code?: number }).code !== 11000) throw err;
    return (await Encounter.findOne({ user_id: userId, day }))!;
  }
};

export const dueCount = async (userId: string, now: Date) =>
  Learning.countDocuments({
    ...(await liveLearningsFilter(userId)),
    next_review_at: { $lte: now },
  });

// Run by the study saves after they write: today's Pokémon is caught once
// nothing is due.
export const catchIfDone = async (userId: string, now: Date) => {
  const today = await todayEncounter(userId, now, { justStudied: true });
  if (today === 'complete' || today === 'rest' || today.caught_at) return;
  if ((await dueCount(userId, now)) > 0) return;

  await Encounter.updateOne(
    { _id: today._id, caught_at: null },
    { $set: { caught_at: now } }
  );
};

// Caught: everything in the Pokédex. Ran away: met on a past day and still not
// in it (today's can still be caught).
export const pokedexSummary = async (userId: string, now: Date) => {
  const [inPokedex, missed] = await Promise.all([
    readPokedex(userId),
    Encounter.distinct('pokemon_id', {
      user_id: userId,
      caught_at: null,
      day: { $lt: studyDay(now) },
    }),
  ]);

  const byId = (ids: Iterable<number>) => [...ids].sort((a, b) => a - b);
  return {
    caught: byId(inPokedex.keys()).map((id) => {
      const { date, shiny } = inPokedex.get(id)!;
      return { id, name: speciesName(id), shiny, caught_at: date };
    }),
    ran_away: byId(missed)
      .filter((id) => !inPokedex.has(id))
      .map((id) => ({ id, name: speciesName(id) })),
  };
};
