import { Encounter } from '../models/encounter';
import { Partner } from '../models/partner';

export interface PokedexEntry {
  // The day it was caught or evolved into, whichever came first.
  date: Date;
  shiny: boolean;
}
export type PokedexEntries = ReadonlyMap<number, PokedexEntry>;

interface Catch {
  pokemon_id: number;
  caught_at: Date;
  shiny: boolean;
}
interface Evolution {
  from_id: number;
  pokemon_id: number;
  evolved_at: Date;
}

export const caughtBy = (userId: string) =>
  Encounter.find<Catch>({ user_id: userId, caught_at: { $ne: null } });

// Evolutions come oldest first, so a form's own colours are known before the
// one it evolves into. A shiny slot stays shiny.
export const pokedexEntries = (
  catches: readonly Catch[],
  evolutions: readonly Evolution[]
): PokedexEntries => {
  const entries = new Map<number, PokedexEntry>();
  const add = (id: number, date: Date, shiny: boolean) => {
    const entry = entries.get(id);
    entries.set(id, {
      date: entry && entry.date < date ? entry.date : date,
      shiny: shiny || (entry?.shiny ?? false),
    });
  };
  for (const c of catches) add(c.pokemon_id, c.caught_at, c.shiny);
  for (const e of evolutions) {
    add(e.pokemon_id, e.evolved_at, entries.get(e.from_id)?.shiny ?? false);
  }
  return entries;
};

// The learner's Pokédex: each Pokémon they caught or evolved a partner into.
export const readPokedex = async (userId: string): Promise<PokedexEntries> => {
  const [catches, partner] = await Promise.all([
    caughtBy(userId),
    Partner.findOne({ user_id: userId }),
  ]);
  return pokedexEntries(catches, partner?.evolutions ?? []);
};
