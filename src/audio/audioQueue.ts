import { HydratedDocument } from 'mongoose';
import { Card, CardDoc } from '../models/card';
import { LookupCount } from '../models/lookupCount';
import { speakWord, voiceSettings } from '../ai/speakWord';
import { dictionarySettings, findRecording } from './dictionary';
import { storeAudio, StoreOptions } from './storeAudio';

// The audio queue (SPEC-word-audio.md): cards wait here, in the API's memory,
// and get their audio one at a time, from the dictionary when it has a
// recording of the word, otherwise from the voice model. A restart drops the
// queue, and the deck's audio button queues those cards again; only the day's
// dictionary lookups are counted in the database. Nothing retries.

// Merriam-Webster's free key allows 1,000 lookups a day.
const LOOKUPS_A_DAY = 1000;

const waiting: string[] = [];
// The card the run is giving audio to now, if any.
let current: string | undefined;
let running = false;
// When the last voice call started, and whether one answered 429 in this run.
let lastVoiceAt = 0;
let voiceStopped = false;

// Words compare trimmed and ignoring capitals.
const normal = (word: unknown) => String(word ?? '').trim().toLowerCase();

// A card needs audio when it has none, or when the file this part attached
// says another word. A file the admin uploaded is never replaced.
const needsAudio = (card: CardDoc): boolean => {
  const audio = card.get('attachments')?.[0];
  if (!audio) return true;
  if (!audio.source) return false;
  return normal(audio.word) !== normal(card.get('fields.word'));
};

// When the word changes, the file this part made for the old word goes at
// once: no audio is better than the wrong word. An uploaded file is never
// touched. The update matches the card only as the save left it, so audio the
// queue attached in between stays.
const dropStaleAudio = async (card: HydratedDocument<CardDoc>) => {
  const audio = card.get('attachments')?.[0];
  if (!audio?.source || !needsAudio(card)) return card;
  const dropped = await Card.findOneAndUpdate(
    {
      _id: card._id,
      'fields.word': card.get('fields.word'),
      'attachments.0._id': audio._id,
    },
    { $set: { attachments: [] } },
    { new: true }
  );
  return dropped ?? card;
};

// One line for each card left without audio: its id and a fixed reason, never
// a provider's answer or a URL, since Merriam-Webster's key is in its URLs.
const leave = (id: string, reason: string) =>
  console.log(`word-audio: card ${id} left without audio (${reason})`);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Counts a lookup against today's allowance (UTC), in the database so that a
// restart doesn't reset it; false once the day's lookups are used up.
const takeLookup = async () => {
  const day = new Date().toISOString().slice(0, 10);
  await LookupCount.updateOne(
    { day },
    { $setOnInsert: { count: 0 } },
    { upsert: true }
  );
  const taken = await LookupCount.updateOne(
    { day, count: { $lt: LOOKUPS_A_DAY } },
    { $inc: { count: 1 } }
  );
  return taken.modifiedCount === 1;
};

// The card as it is now, if it still needs audio for this word.
const stillNeeds = async (id: string, word: string) => {
  const card = await Card.findById(id);
  if (!card || !needsAudio(card)) return undefined;
  if (normal(card.get('fields.word')) !== normal(word)) return undefined;
  return card;
};

// Attaches the file only while the card still needs audio for this word: a
// re-read first, then an update that matches the card only as re-read, so a
// save landing in between wins. A file stored but not attached stays where it
// is, as a replaced upload does.
const attach = async (
  id: string,
  word: string,
  bytes: Buffer,
  { source, ext }: Omit<StoreOptions, 'word'>
) => {
  const card = await stillNeeds(id, word);
  if (!card) return;
  const file = await storeAudio(bytes, { source, word, ext });
  const first = card.get('attachments')?.[0];
  await Card.updateOne(
    {
      _id: card._id,
      'fields.word': card.get('fields.word'),
      ...(first
        ? { 'attachments.0._id': first._id }
        : { 'attachments.0': { $exists: false } }),
    },
    { $set: { attachments: [{ ...file, source, word }] } }
  );
};

const giveVoice = async (id: string, word: string) => {
  const settings = voiceSettings();
  if (!settings)
    return leave(id, 'the dictionary has no recording of this word');
  if (voiceStopped)
    return leave(id, 'the voice model answered 429 earlier in this run');

  // Calls start at least 60 / N + 1 seconds apart, inside the model's limit
  // of N a minute.
  const gap = (60 / settings.perMinute + 1) * 1000;
  for (let left = lastVoiceAt + gap - Date.now(); left > 0; ) {
    await sleep(left);
    left = lastVoiceAt + gap - Date.now();
  }
  // The wait can be 21 s, and a call spends one of the day's few files.
  if (!(await stillNeeds(id, word))) return;
  lastVoiceAt = Date.now();
  const voice = await speakWord(word);
  if (voice.kind === 'quota') {
    voiceStopped = true;
    return leave(id, 'the voice model answered 429');
  }
  if (voice.kind === 'failed') return leave(id, voice.reason);
  await attach(id, word, voice.bytes, { source: 'ai', ext: 'wav' });
};

const giveAudio = async (id: string) => {
  const card = await Card.findById(id);
  if (!card || !needsAudio(card)) return;
  const word = String(card.get('fields.word'));

  if (dictionarySettings()) {
    // When the dictionary can't answer (today's lookups are used up, or the
    // lookup fails), the card waits without a voice call, so the voice model's
    // few files go only to words the dictionary lacks.
    if (!(await takeLookup()))
      return leave(id, 'the dictionary lookups for today are used up');
    const recording = await findRecording(word);
    if (recording.kind === 'failed') return leave(id, recording.reason);
    if (recording.kind === 'found')
      return attach(id, word, recording.bytes, {
        source: 'merriam-webster',
        ext: 'mp3',
      });
  }
  await giveVoice(id, word);
};

// Takes the cards in order until none is left. A failure ends that card's
// turn, never the run.
const run = async () => {
  running = true;
  voiceStopped = false;
  while (waiting.length) {
    const id = waiting.shift() as string;
    current = id;
    try {
      await giveAudio(id);
    } catch (err) {
      // The name only: a message may hold a provider's answer or a URL.
      leave(id, err instanceof Error ? err.name : 'an unexpected failure');
    }
  }
  current = undefined;
  running = false;
};

// Whether the card is waiting in the queue or getting its audio now.
const isQueued = (id: string) => id === current || waiting.includes(id);

// Whether a source of audio is set up: the dictionary, the voice model or both.
const audioReady = () => Boolean(dictionarySettings() || voiceSettings());

// Queues each card once, and starts a run unless one is going. With neither
// source set up nothing is queued, so saves work as they did.
const queueAudio = (ids: string[]) => {
  if (!audioReady()) return;
  for (const id of ids) if (!waiting.includes(id)) waiting.push(id);
  if (!running) void run();
};

export { needsAudio, dropStaleAudio, queueAudio, isQueued, audioReady };
