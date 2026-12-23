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

const getToday = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.currentUser!.id;
    const [today, partner] = await Promise.all([
      todayEncounter(userId, new Date()),
      // Today's Pokémon shows even when the partner can't be read.
      partnerToday(userId).catch((err) => {
        console.error(err);
        return { partner: null, can_pick_partner: false };
      }),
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

    res.status(200).json({ success: true, data: { ...encounter, ...partner } });
  }
);

const getPokedex = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.currentUser!.id;
    const [{ caught, ran_away }, partner] = await Promise.all([
      pokedexSummary(userId, new Date()),
      Partner.findOne({ user_id: userId }),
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
