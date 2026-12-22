import { SPECIES, Species } from './pokemon';

const SECOND_FORMS_FROM = 7;
const FINAL_FORMS_FROM = 30;
const MILESTONE_EVERY = 50;

// The main games' 1 in 4096 would never come at one Pokémon a day.
export const SHINY_ODDS = 20;

export const rollShiny = (random: () => number = Math.random): boolean =>
  random() < 1 / SHINY_ODDS;

// reach: the streak the learner will have once they study today.
export const pickPokemon = (
  caught: ReadonlySet<number>,
  reach: number,
  random: () => number = Math.random
): number | null => {
  const left = SPECIES.filter((s) => !caught.has(s.id));
  const nonLegendary = left.filter((s) => !s.legendary);
  const legendary = left.filter((s) => s.legendary);

  let pool: Species[];
  if (nonLegendary.length === 0) {
    pool = legendary;
  } else if (
    reach > 0 &&
    reach % MILESTONE_EVERY === 0 &&
    legendary.length > 0
  ) {
    pool = legendary;
  } else {
    let maxStage =
      reach < SECOND_FORMS_FROM ? 0 : reach < FINAL_FORMS_FROM ? 1 : 2;
    // Once every form the streak allows is caught, the next forms up appear.
    while (maxStage < 2 && !nonLegendary.some((s) => s.stage <= maxStage)) {
      maxStage += 1;
    }
    pool = nonLegendary.filter((s) => s.stage <= maxStage);
  }

  return pool.length > 0 ? pool[Math.floor(random() * pool.length)].id : null;
};
