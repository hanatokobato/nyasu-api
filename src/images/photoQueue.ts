import { Deck, DeckDoc } from '../models/deck';
import { makeScene } from '../ai/pictureIdea';
import { drawPicture, imageSettings } from '../ai/drawPicture';
import { storeDeckPhoto } from './storeDeckPhoto';

// The picture queue (SPEC-deck-image.md): decks wait here, in the API's
// memory, and get an AI picture one at a time: a scene from the text model,
// then a picture of it from Cloudflare. A restart drops the queue, and the
// list's button queues those decks again. Nothing retries.

const waiting: string[] = [];
// The deck the run is making a picture for now, if any.
let current: string | undefined;
let running = false;
// When the last scene call started, and whether a model answered 429 in this
// run.
let lastSceneAt = 0;
let stopped = false;

// The fields the rule reads.
interface DeckPhotoFields {
  name: string;
  photo?: string | null;
  photoSource?: string | null;
  photoName?: string | null;
}

// Names compare in one Unicode form, trimmed, with each run of spaces as one,
// and ignoring capitals: a keyboard that types accents as separate marks, or a
// doubled space, doesn't make a new name.
const normal = (name: unknown) =>
  String(name ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

// A deck needs a picture when it has no photo, or when the picture this part
// made is for another name. A photo the admin uploaded never needs replacing.
const needsPhoto = (deck: DeckPhotoFields): boolean => {
  if (!deck.photo) return true;
  return (
    deck.photoSource === 'ai' && normal(deck.photoName) !== normal(deck.name)
  );
};

// One line for each deck left without its picture: its id and a fixed reason,
// never a provider's answer, a URL or the token.
const leave = (id: string, reason: string) =>
  console.log(`deck-image: deck ${id} left without a picture (${reason})`);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Turns start at least 60 / N + 1 seconds apart, N being AI_IMAGE_PER_MINUTE:
// 7 s in production, which keeps the queue to 9 of the text model's 15 calls a
// minute and leaves the rest to explain, card-fill and word-suggest.
const waitForTurn = async () => {
  const perMinute = imageSettings()?.perMinute;
  if (!perMinute) return;
  const gap = (60 / perMinute + 1) * 1000;
  for (let left = lastSceneAt + gap - Date.now(); left > 0; ) {
    await sleep(left);
    left = lastSceneAt + gap - Date.now();
  }
};

// The deck as it is now, if it still needs a picture for this name.
const stillNeeds = async (id: string, name: string) => {
  const deck = await Deck.findById(id);
  if (!deck || !needsPhoto(deck)) return undefined;
  if (normal(deck.name) !== normal(name)) return undefined;
  return deck;
};

// Attaches the picture only while the deck still needs one for this name: a
// re-read first, then an update that matches the deck only as re-read, so a
// save landing in between wins.
const attach = async (id: string, name: string, bytes: Buffer) => {
  const deck = await stillNeeds(id, name);
  if (!deck) return;
  const photo = await storeDeckPhoto(bytes, name);
  await Deck.updateOne(
    { _id: deck._id, name: deck.name, photo: deck.photo ?? null },
    { $set: { photo, photoSource: 'ai', photoName: name } }
  );
};

// The scene, then the picture of it: a queue turn and the form's press both
// make these two calls. A 429 from either model comes back as 'quota'.
type Drawn =
  | { kind: 'ok'; bytes: Buffer }
  | { kind: 'quota'; reason: string }
  | { kind: 'failed'; reason: string };

const draw = async (deck: DeckDoc): Promise<Drawn> => {
  const scene = await makeScene(deck);
  if (scene.kind === 'quota')
    return { kind: 'quota', reason: 'the text model answered 429' };
  if (scene.kind === 'failed') return scene;
  const picture = await drawPicture(scene.scene);
  if (picture.kind === 'quota')
    return { kind: 'quota', reason: 'the picture model answered 429' };
  if (picture.kind === 'failed') return picture;
  return { kind: 'ok', bytes: picture.bytes };
};

// One deck's turn. It waits for its time, then reads the deck again: one
// deleted or no longer needing a picture is skipped. After a 429 the run makes
// no further calls, so each deck still waiting is left without the wait.
const givePhoto = async (id: string) => {
  if (!stopped) await waitForTurn();
  const deck = await Deck.findById(id);
  if (!deck || !needsPhoto(deck)) return;
  if (stopped) return leave(id, 'a model answered 429 earlier in this run');
  const name = deck.name;

  lastSceneAt = Date.now();
  const drawn = await draw(deck);
  if (drawn.kind === 'quota') stopped = true;
  if (drawn.kind !== 'ok') return leave(id, drawn.reason);
  await attach(id, name, drawn.bytes);
};

// Takes the decks in order until none is left. A failure ends that deck's
// turn, never the run; a 429 ends the run's calls. Each run starts fresh.
const run = async () => {
  running = true;
  stopped = false;
  while (waiting.length) {
    const id = waiting.shift() as string;
    current = id;
    try {
      await givePhoto(id);
    } catch (err) {
      // The name only: a message may hold a provider's answer or a URL.
      leave(id, err instanceof Error ? err.name : 'an unexpected failure');
    }
  }
  current = undefined;
  running = false;
};

// Whether the deck is waiting in the queue or getting its picture now.
const isQueued = (id: string) => id === current || waiting.includes(id);

// The decks waiting or being made now, taken at once: a page of decks reads it
// before the decks themselves (see deckDetail in decksController.ts).
const queuedPhotos = () =>
  new Set(current === undefined ? waiting : [current, ...waiting]);

// The decks that need a picture and aren't waiting or being made, oldest
// first, whatever the search or page. `queued` is the snapshot a page of decks
// took before its query (see deckDetail in decksController.ts), so the page
// and the count agree: a deck shown as not pending and without its picture is
// counted.
const decksNeedingPhoto = async (queued = queuedPhotos()) => {
  const decks = await Deck.find(
    {},
    { name: 1, photo: 1, photoSource: 1, photoName: 1 }
  ).sort({ _id: 1 });
  return decks
    .filter((deck) => needsPhoto(deck) && !queued.has(String(deck.id)))
    .map((deck) => String(deck.id));
};

// The form's press: a new picture for the deck at once, with no queue and no
// spacing, even when its picture is for its name. The update holds the photo
// as read, so an upload or the queue's picture landing meanwhile wins. A press
// that gives no picture logs its line, as a turn does.
const makePhotoNow = async (
  deck: DeckDoc
): Promise<'made' | 'quota' | 'failed'> => {
  const id = String(deck.id);
  try {
    const drawn = await draw(deck);
    if (drawn.kind !== 'ok') {
      leave(id, drawn.reason);
      return drawn.kind;
    }
    const photo = await storeDeckPhoto(drawn.bytes, deck.name);
    await Deck.updateOne(
      { _id: deck._id, photo: deck.photo ?? null },
      { $set: { photo, photoSource: 'ai', photoName: deck.name } }
    );
    return 'made';
  } catch (err) {
    // The name only: a message may hold a provider's answer or a URL.
    leave(id, err instanceof Error ? err.name : 'an unexpected failure');
    return 'failed';
  }
};

// Whether pictures can be made: all four AI_IMAGE_* settings and the three
// AI_* text settings.
const photoReady = () => {
  const { AI_BASE_URL, AI_MODEL, AI_API_KEY } = process.env;
  return Boolean(imageSettings() && AI_BASE_URL && AI_MODEL && AI_API_KEY);
};

// Queues each deck once, and starts a run unless one is going. The deck being
// made now can be queued again, so a rename during its turn still gets a
// picture for the new name. Without the settings nothing is queued, so saves
// work as they did.
const queuePhotos = (ids: string[]) => {
  if (!photoReady()) return;
  for (const id of ids) if (!waiting.includes(id)) waiting.push(id);
  if (!running) void run();
};

export {
  needsPhoto,
  queuePhotos,
  isQueued,
  queuedPhotos,
  decksNeedingPhoto,
  makePhotoNow,
  photoReady,
};
