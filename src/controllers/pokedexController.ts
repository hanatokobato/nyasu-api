import { NextFunction, Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { Partner } from '../models/partner';
import { pokedexSummary, todayEncounter } from '../pokedex/encounters';
import { pointsToEvolve } from '../pokedex/evolution';
import {
  evolvePartner,
  growthOf,
  partnerToday,
  pickPartner,
} from '../pokedex/partner';
import { FORMS, POKEDEX_SIZE, speciesName } from '../pokedex/pokemon';
import { skillsDueCount, unlockedSkillNames } from '../pokedex/skillProgress';

// Today's Pokémon shows even when the rest of the answer can't be read.
const orElse =
  <T>(fallback: T) =>
  (err: unknown) => {
    console.error(err);
    return fallback;
  };

const partnerWithSkills = async (userId: string) => {
  const { partner, can_pick_partner } = await partnerToday(userId);
  const skills =
    partner &&
    (await unlockedSkillNames(userId, partner.id).catch(orElse<string[]>([])));
  return { partner: partner && { ...partner, skills }, can_pick_partner };
};

const getToday = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.currentUser!.id;
    const now = new Date();
    const [today, partner, skillsDue] = await Promise.all([
      todayEncounter(userId, now),
      partnerWithSkills(userId).catch(
        orElse({ partner: null, can_pick_partner: false })
      ),
      skillsDueCount(userId, now).catch(orElse(0)),
    ]);
    const encounter =
      today === 'rest' || today === 'complete'
        ? { state: today, pokemon: null, caught_at: null }
        : {
            state: today.caught_at ? 'caught' : 'wild',
            pokemon: {
              id: today.pokemon_id,
              name: speciesName(today.pokemon_id),
              shiny: today.shiny,
            },
            caught_at: today.caught_at,
          };

    res.status(200).json({
      success: true,
      data: { ...encounter, ...partner, skills_due: skillsDue },
    });
  }
);

const getPokedex = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.currentUser!.id;
    const now = new Date();
    const [{ caught, ran_away }, partner, skillsDue] = await Promise.all([
      pokedexSummary(userId, now),
      Partner.findOne({ user_id: userId }),
      skillsDueCount(userId, now),
    ]);

    res.status(200).json({
      success: true,
      data: {
        total: POKEDEX_SIZE,
        forms: FORMS,
        caught: caught.map((pokemon) => {
          const { points, words } = growthOf(partner, pokemon.id);
          return {
            ...pokemon,
            points,
            goal: pointsToEvolve(pokemon.id),
            words,
          };
        }),
        ran_away,
        partner_id: partner?.pokemon_id ?? null,
        skills_due: skillsDue,
      },
    });
  }
);

const putPartner = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const partner = await pickPartner(
      req.currentUser!.id,
      req.body?.pokemon_id
    );

    res.status(200).json({ success: true, data: partner });
  }
);

const postEvolve = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const evolution = await evolvePartner(
      req.currentUser!.id,
      req.body?.pokemon_id,
      new Date()
    );

    res.status(200).json({ success: true, data: evolution });
  }
);

export { getPokedex, getToday, postEvolve, putPartner };
