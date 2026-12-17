import dotenv from 'dotenv';
dotenv.config({ path: './.env' });
import morgan from 'morgan';
import express, { Request, Response, NextFunction } from 'express';
import { json } from 'body-parser';

import { decksRouter } from './routes/decks';
import { errorHandler } from './middlewares/error-handler';
import { AppError } from './utils/appError';
import mongoose from 'mongoose';
import cors from 'cors';
import { cardsRouter } from './routes/cards';
import { learningRouter } from './routes/learnings';
import { authRouter } from './routes/auth';
import { remindersRouter } from './routes/reminders';
import { pokedexRouter } from './routes/pokedex';
import { migrateRememberTimes } from './models/learning';

const app = express();
app.use(express.static('files'));
app.use(morgan('dev'));
app.use(json());
app.use(
  cors({
    // Needed while the front end sends its requests withCredentials.
    credentials: true,
    origin: process.env.CORS_ORIGIN?.split(' '),
  })
);

app.use('/api/v1/decks', decksRouter);
app.use('/api/v1/cards', cardsRouter);
app.use('/api/v1/learnings', learningRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/reminders', remindersRouter);
app.use('/api/v1/pokedex', pokedexRouter);

app.all('*', (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

app.use(errorHandler);

const start = async () => {
  try {
    await mongoose.connect(process.env.DATABASE_URL!);
  } catch (err) {
    // Mongoose does not retry the initial connection, so a server that kept
    // running here would answer every request with a buffering timeout.
    // Exiting lets the platform restart the process until the database is
    // reachable again (an idle Atlas cluster pauses itself, for instance).
    console.error(err);
    process.exit(1);
  }

  // Before listening, so no request sees a learning without a level.
  await migrateRememberTimes();

  app.listen(3000, () => {
    console.log('Listening on port 3000!');
  });
};

start();
