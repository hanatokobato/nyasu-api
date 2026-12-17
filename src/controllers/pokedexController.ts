import { NextFunction, Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { pokedexSummary, todayEncounter } from '../pokedex/encounters';
import { POKEDEX_SIZE, speciesName } from '../pokedex/pokemon';

const getToday = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const today = await todayEncounter(req.currentUser!.id, new Date());
    const data =
      today === 'rest' || today === 'complete'
        ? { state: today, pokemon: null, caught_at: null }
        : {
            state: today.caught_at ? 'caught' : 'wild',
            pokemon: {
              id: today.pokemon_id,
              name: speciesName(today.pokemon_id),
            },
            caught_at: today.caught_at,
          };

    res.status(200).json({ success: true, data });
  }
);

const getPokedex = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { caught, ran_away } = await pokedexSummary(
      req.currentUser!.id,
      new Date()
    );

    res.status(200).json({
      success: true,
      data: { total: POKEDEX_SIZE, caught, ran_away },
    });
  }
);

export { getPokedex, getToday };
