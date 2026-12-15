import express from 'express';
import * as remindersController from '../controllers/remindersController';
import { protect } from '../controllers/authController';
import { requireMailSecret } from '../middlewares/mailSecret';

const router = express.Router();

router
  .route('/')
  .get(protect, remindersController.getReminder)
  .put(protect, remindersController.updateReminder);

router.route('/unsubscribe').post(remindersController.unsubscribe);
router.route('/due').get(requireMailSecret, remindersController.getDue);
router.route('/sent').post(requireMailSecret, remindersController.markSent);

export { router as remindersRouter };
