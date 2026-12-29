import express from 'express';
import * as pokedexController from '../controllers/pokedexController';
import * as skillsController from '../controllers/skillsController';
import { protect } from '../controllers/authController';

const router = express.Router();

router.route('/').get(protect, pokedexController.getPokedex);
router.route('/today').get(protect, pokedexController.getToday);
router.route('/partner').put(protect, pokedexController.putPartner);
router.route('/partner/evolve').post(protect, pokedexController.postEvolve);
router
  .route('/skills/reviews')
  .get(protect, skillsController.getReviews)
  .put(protect, skillsController.putReviews);
router.route('/skills/:key').post(protect, skillsController.postSkill);
router.route('/:id/skills').get(protect, skillsController.getSkills);

export { router as pokedexRouter };
