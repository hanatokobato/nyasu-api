import { Partner, PartnerDoc } from '../models/partner';
import { AppError } from '../utils/appError';
import { nextForms, pointsToEvolve } from './evolution';
import { speciesName } from './pokemon';
import { caughtBy, PokedexEntries, pokedexEntries, readPokedex } from './slots';

// How often a write starts over when another one changed the partner first.
const MAX_TRIES = 5;

export interface PartnerView {
  id: number;
  name: string;
  shiny: boolean;
  points: number;
  goal: number | null;
  words: number;
  next_forms: { id: number; name: string; in_pokedex: boolean }[];
}

export const growthOf = (doc: PartnerDoc | null, id: number) => {
  const growth = doc?.growth?.get(String(id));
  return { points: growth?.points ?? 0, words: growth?.words ?? 0 };
};

export const partnerView = (
  doc: PartnerDoc | null,
  inPokedex: PokedexEntries
): PartnerView | null => {
  if (!doc) return null;

  const id = doc.pokemon_id;
  const { points, words } = growthOf(doc, id);
  return {
    id,
    name: speciesName(id),
    shiny: inPokedex.get(id)?.shiny ?? false,
    points,
    goal: pointsToEvolve(id),
    words,
    next_forms: nextForms(id).map((form) => ({
      id: form,
      name: speciesName(form),
      in_pokedex: inPokedex.has(form),
    })),
  };
};

// The partner's part of GET /pokedex/today.
export const partnerToday = async (userId: string) => {
  const [doc, inPokedex] = await Promise.all([
    Partner.findOne({ user_id: userId }),
    readPokedex(userId),
  ]);
  return {
    partner: partnerView(doc, inPokedex),
    can_pick_partner: inPokedex.size > 0,
  };
};

export const pickPartner = async (
  userId: string,
  pokemonId: unknown
): Promise<PartnerView> => {
  const inPokedex = await readPokedex(userId);
  if (typeof pokemonId !== 'number' || !inPokedex.has(pokemonId)) {
    throw new AppError('Bạn chưa có Pokémon này.', 400);
  }

  const pick = () =>
    Partner.findOneAndUpdate(
      { user_id: userId },
      { $set: { pokemon_id: pokemonId } },
      { upsert: true, new: true }
    );
  // Two first picks at once: the later one finds the document on its retry.
  const doc = await pick().catch((err) => {
    if ((err as { code?: number }).code !== 11000) throw err;
    return pick();
  });
  return partnerView(doc, inPokedex)!;
};

// The words of a study save, for the partner of that moment.
export const addPartnerWords = async (userId: string, count: number) => {
  if (count === 0) return;

  for (let i = 0; i < MAX_TRIES; i++) {
    const doc = await Partner.findOne({ user_id: userId });
    if (!doc) return;

    const id = doc.pokemon_id;
    const { matchedCount } = await Partner.updateOne(
      { user_id: userId, pokemon_id: id },
      {
        $inc: { [`growth.${id}.points`]: count, [`growth.${id}.words`]: count },
      }
    );
    if (matchedCount > 0) return;
  }
  throw new Error('The partner kept changing; its words were not added.');
};

export const evolvePartner = async (
  userId: string,
  toId: unknown,
  now: Date
): Promise<{ partner: PartnerView; new_in_pokedex: boolean }> => {
  const catches = await caughtBy(userId);

  for (let i = 0; i < MAX_TRIES; i++) {
    const doc = await Partner.findOne({ user_id: userId });
    if (!doc) break;

    const from = doc.pokemon_id;
    const goal = pointsToEvolve(from);
    const to = nextForms(from).find((form) => form === toId);
    const { points, words } = growthOf(doc, from);
    if (goal === null || to === undefined || points < goal) break;

    // Only from the exact growth read above: a study save in between would
    // otherwise lose its points.
    const evolved = await Partner.findOneAndUpdate(
      {
        user_id: userId,
        pokemon_id: from,
        [`growth.${from}.points`]: points,
        [`growth.${from}.words`]: words,
      },
      {
        $set: { pokemon_id: to, [`growth.${from}`]: { points: 0, words: 0 } },
        $inc: {
          [`growth.${to}.points`]: points - goal,
          [`growth.${to}.words`]: words,
        },
        $push: {
          evolutions: { from_id: from, pokemon_id: to, evolved_at: now },
        },
      },
      { new: true }
    );
    if (evolved) {
      return {
        partner: partnerView(
          evolved,
          pokedexEntries(catches, evolved.evolutions)
        )!,
        new_in_pokedex: !pokedexEntries(catches, doc.evolutions).has(to),
      };
    }
  }
  throw new AppError('Pokémon này chưa thể tiến hóa lúc này.', 409);
};
