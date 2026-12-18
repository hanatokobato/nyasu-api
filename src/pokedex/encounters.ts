import { Types } from 'mongoose';
import { Card } from '../models/card';
import { Deck } from '../models/deck';
import { Encounter, EncounterDoc } from '../models/encounter';
import { Learning, liveLearningsFilter } from '../models/learning';
import { currentStreak, studyDay } from '../models/studyStreak';
import { pickPokemon } from './pick';
import { POKEDEX_SIZE, speciesName } from './pokemon';

export const caughtIds = async (userId: string) =>
  new Set<number>(
    await Encounter.distinct('pokemon_id', {
      user_id: userId,
      caught_at: { $ne: null },
    })
  );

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

  const caught = await caughtIds(userId);
  if (caught.size >= POKEDEX_SIZE) return 'complete';
  if (!justStudied && !(await somethingToStudy(userId, now))) return 'rest';

  const { streakDays, studiedToday } = await currentStreak(userId, now);
  const reach = studiedToday ? streakDays : streakDays + 1;
  const pokemonId = pickPokemon(caught, reach);
  if (pokemonId === null) return 'complete';

  try {
    return await Encounter.findOneAndUpdate(
      { user_id: userId, day },
      { $setOnInsert: { pokemon_id: pokemonId, caught_at: null } },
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

// Caught: the earliest catch of each Pokémon. Ran away: met on a past day and
// never caught on any day (today's can still be caught).
export const pokedexSummary = async (userId: string, now: Date) => {
  const encounters = await Encounter.find({ user_id: userId });
  const today = studyDay(now);
  const caughtAt = new Map<number, Date>();
  const missed = new Set<number>();
  for (const { pokemon_id: id, day, caught_at } of encounters) {
    if (caught_at) {
      const earlier = caughtAt.get(id);
      if (!earlier || caught_at < earlier) caughtAt.set(id, caught_at);
    } else if (day < today) {
      missed.add(id);
    }
  }

  const byId = (ids: Iterable<number>) => [...ids].sort((a, b) => a - b);
  return {
    caught: byId(caughtAt.keys()).map((id) => ({
      id,
      name: speciesName(id),
      caught_at: caughtAt.get(id)!,
    })),
    ran_away: byId(missed)
      .filter((id) => !caughtAt.has(id))
      .map((id) => ({ id, name: speciesName(id) })),
  };
};
