import { aiModel } from '../ai/client';
import {
  PROMPT_VERSION,
  sentencesKey,
  wordText,
  writeSentences,
} from '../ai/levelSentences';
import { Card } from '../models/card';
import { LevelSentences } from '../models/levelSentences';
import { AppError } from '../utils/appError';

// The sentence queue (SPEC-new-sentence.md): the words a learner answered right
// wait here, in the API's memory, and get their sentences one word at a time.
// A restart drops the queue. Nothing retries: a word left without sentences is
// queued again after its next right review.

// The most words one saved review may queue.
const WORDS_A_REVIEW = 20;
// Calls start this far apart: at most 9 of the text model's 15 a minute, which
// leaves the rest to the AI buttons. The picture queue has the same pace of its
// own, so while both run they can meet a 429.
const GAP_MS = 7000;

const waiting: string[] = [];
let running = false;
let lastCallAt = 0;
// Whether the AI answered 429 in this run, and how its words went.
let stopped = false;
let written = 0;
let left = 0;

// One line for each word left without sentences: its card's id and a fixed
// reason, never a word or an answer.
const leave = (id: string, reason: string) => {
  left += 1;
  console.log(`new-sentence: card ${id} left without sentences (${reason})`);
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Only the local checks set SENTENCE_GAP_MS, so they don't take minutes.
const waitForTurn = async () => {
  const gap = Number(process.env.SENTENCE_GAP_MS ?? GAP_MS);
  for (let wait = lastCallAt + gap - Date.now(); wait > 0; ) {
    await sleep(wait);
    wait = lastCallAt + gap - Date.now();
  }
};

// One word's turn. It waits for its time, then reads the card again: one that
// is gone, or whose word got its sentences meanwhile, is skipped. After a 429
// the run makes no further calls.
const giveSentences = async (id: string) => {
  if (stopped) return leave(id, 'the AI answered 429 earlier in this run');
  await waitForTurn();
  const card = await Card.findById(id);
  if (!card) return;
  const text = wordText(card);
  const key = sentencesKey(text);
  if (await LevelSentences.exists({ key })) return;

  lastCallAt = Date.now();
  const sentences = await writeSentences(text);
  await LevelSentences.create({
    key,
    word: text.word,
    meaning: text.meaning,
    sentences,
    model: aiModel(),
    prompt_version: PROMPT_VERSION,
  });
  written += 1;
};

// Takes the words in order until none is left. A failure ends that word's turn,
// never the run. Its last line shows on Render that the feature works.
const run = async () => {
  running = true;
  stopped = false;
  written = 0;
  left = 0;
  while (waiting.length) {
    const id = waiting.shift() as string;
    try {
      await giveSentences(id);
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 429) {
        stopped = true;
        leave(id, 'the AI answered 429');
      } else if (err instanceof AppError) {
        leave(id, err.message);
      } else {
        // The name only: a message may hold text of the card.
        leave(id, err instanceof Error ? err.name : 'an unexpected failure');
      }
    }
  }
  running = false;
  if (written + left > 0) {
    const words = `${written} word${written === 1 ? '' : 's'}`;
    console.log(`new-sentence: ${words} got sentences, ${left} left without`);
  }
};

const aiReady = () => {
  const { AI_BASE_URL, AI_MODEL, AI_API_KEY } = process.env;
  return Boolean(AI_BASE_URL && AI_MODEL && AI_API_KEY);
};

// Queues the cards whose word has no sentences yet, one card for each word and
// meaning, and starts a run unless one is going. Without the AI settings
// nothing is queued, so a review works as it did.
const queueSentences = async (cardIds: string[]): Promise<void> => {
  if (!aiReady() || cardIds.length === 0) return;
  const cards = await Card.find({ _id: { $in: cardIds } });
  const idByKey = new Map(
    cards.map((card) => [sentencesKey(wordText(card)), String(card.id)])
  );
  const saved = await LevelSentences.distinct('key', {
    key: { $in: [...idByKey.keys()] },
  });
  for (const key of saved) idByKey.delete(key);
  for (const id of [...idByKey.values()].slice(0, WORDS_A_REVIEW)) {
    if (!waiting.includes(id)) waiting.push(id);
  }
  if (waiting.length && !running) void run();
};

export { queueSentences };
