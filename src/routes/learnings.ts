import express from 'express';
import * as learningsController from '../controllers/learningsController';
import * as storyController from '../controllers/storyController';
import { protect } from '../controllers/authController';

const router = express.Router();

router
  .route('/')
  .post(protect, learningsController.addLearning)
  .get(protect, learningsController.getLearnings)
  .put(protect, learningsController.updateLearnings);

router.route('/reviews').get(protect, learningsController.getReviews);
router.route('/practice').get(protect, learningsController.getPractice);
router.route('/story').post(protect, storyController.createStory);

export { router as learningRouter };
