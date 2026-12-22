import express from 'express';
import * as pokedexController from '../controllers/pokedexController';
import { protect } from '../controllers/authController';

const router = express.Router();

router.route('/').get(protect, pokedexController.getPokedex);
router.route('/today').get(protect, pokedexController.getToday);
router.route('/partner').put(protect, pokedexController.putPartner);
router.route('/partner/evolve').post(protect, pokedexController.postEvolve);

export { router as pokedexRouter };
