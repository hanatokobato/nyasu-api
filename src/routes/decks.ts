import express from 'express';
import * as decksController from '../controllers/decksController';
import * as suggestionsController from '../controllers/suggestionsController';
import * as authController from './../controllers/authController';

const router = express.Router();

router
  .route('/')
  .get(authController.protect, decksController.getDecks)
  .post(
    authController.protect,
    authController.requireAdmin,
    decksController.uploadDeckPhoto,
    decksController.resizePhoto,
    decksController.createDeck
  );

// Before '/:id', so 'photos' is never taken for a deck id.
router
  .route('/photos')
  .post(
    authController.protect,
    authController.requireAdmin,
    decksController.createDeckPhotos
  );

router
  .route('/:id')
  .get(authController.protect, decksController.showDeck)
  .put(
    authController.protect,
    authController.requireAdmin,
    decksController.uploadDeckPhoto,
    decksController.resizePhoto,
    decksController.updateDeck
  )
  .delete(
    authController.protect,
    authController.requireAdmin,
    decksController.deleteDeck
  );

router
  .route('/:id/suggestions')
  .post(
    authController.protect,
    authController.requireAdmin,
    suggestionsController.createSuggestions
  );

router
  .route('/:id/audio')
  .post(
    authController.protect,
    authController.requireAdmin,
    decksController.createDeckAudio
  );

router
  .route('/:id/photo')
  .post(
    authController.protect,
    authController.requireAdmin,
    decksController.createDeckPhoto
  );

export { router as decksRouter };
