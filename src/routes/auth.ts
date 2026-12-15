import express from 'express';
import * as authController from '../controllers/authController';

const router = express.Router();

router.route('/signup').post(authController.signup);
router.route('/login').post(authController.login);
router.route('/logout').delete(authController.protect, authController.logout);
router.route('/user').get(authController.protect, authController.currentUser);
router.route('/confirm').post(authController.confirmEmail);
router
  .route('/confirmation')
  .post(authController.protect, authController.resendConfirmation);

export { router as authRouter };
