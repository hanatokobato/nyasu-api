import { Encounter } from '../models/encounter';
import { Partner } from '../models/partner';

// The learner's Pokédex: each Pokémon they caught or evolved a partner into,
// with the day of whichever came first.
export const pokedexDates = async (
  userId: string
): Promise<Map<number, Date>> => {
  const [encounters, partner] = await Promise.all([
    Encounter.find({ user_id: userId, caught_at: { $ne: null } }),
    Partner.findOne({ user_id: userId }),
  ]);

  const dates = new Map<number, Date>();
  const add = (id: number, date: Date) => {
    const earlier = dates.get(id);
    if (!earlier || date < earlier) dates.set(id, date);
  };
  for (const e of encounters) add(e.pokemon_id, e.caught_at!);
  for (const e of partner?.evolutions ?? []) add(e.pokemon_id, e.evolved_at);
  return dates;
};
