// The scene for a deck's picture: the text model turns the deck's name and
// description into one scene, in English, that the picture model can draw
// (SPEC-deck-image.md). Only the name and the description leave the server.
import { AppError } from '../utils/appError';
import { chatCompletion } from './client';

// The deck as the text model sees it.
interface DeckText {
  name: string;
  description?: string | null;
}

// What a scene call gave: the scene, the free quota used up (429), or a
// failure with a fixed reason a log line can show.
type Scene =
  | { kind: 'ok'; scene: string }
  | { kind: 'quota' }
  | { kind: 'failed'; reason: string };

// The instructions ask for at most 200 characters; a scene a little over that
// still draws.
const MAX_SCENE = 300;

// The field is required: optional fields misbehave in Gemini's
// OpenAI-compatible mode.
const SCHEMA = {
  type: 'object',
  properties: { picture: { type: 'string' } },
  required: ['picture'],
};

const INSTRUCTIONS = [
  'You describe one picture for the cover of a deck of English vocabulary cards.',
  'The user message is JSON with the deck\'s name ("deck") and its "description", which is empty when there is none. Either may be in English or Vietnamese.',
  'Answer with JSON only, matching the schema:',
  '- picture: one concrete scene in English, at most 200 characters, that shows what the deck is about, with one clear main subject. No words, letters, numbers, signs or labels in the scene, and no real people or brands.',
].join('\n');

// The answer's scene, trimmed, or a failure with a fixed reason. Never the
// parser's own message: it can quote the answer, and no answer is logged.
const sceneFrom = (content: string): Scene => {
  let answer: unknown;
  try {
    answer = JSON.parse(content);
  } catch {
    return { kind: 'failed', reason: 'scene answer is not JSON' };
  }
  const picture = (answer as { picture?: unknown } | null)?.picture;
  if (typeof picture !== 'string')
    return { kind: 'failed', reason: 'scene answer has no picture field' };
  const scene = picture.trim();
  if (!scene) return { kind: 'failed', reason: 'scene answer is blank' };
  if (scene.length > MAX_SCENE)
    return {
      kind: 'failed',
      reason: `scene answer is over ${MAX_SCENE} characters`,
    };
  return { kind: 'ok', scene };
};

// One call for the deck's scene. It answers with a failure rather than
// throwing: the caller needs only the reason, and an AppError's message is
// never logged. Nothing retries, least of all after a 429
// (SPEC-deck-image.md).
const makeScene = async (deck: DeckText): Promise<Scene> => {
  let content: string;
  try {
    content = await chatCompletion(
      [
        { role: 'system', content: INSTRUCTIONS },
        {
          role: 'user',
          content: JSON.stringify({
            deck: deck.name,
            description: (deck.description ?? '').trim(),
          }),
        },
      ],
      'deck_picture',
      SCHEMA
    );
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    if (error.statusCode === 429) return { kind: 'quota' };
    if (error.statusCode === 503)
      return { kind: 'failed', reason: 'scene call not set up' };
    return { kind: 'failed', reason: 'scene call failed' };
  }
  return sceneFrom(content);
};

export type { Scene };
export { sceneFrom, makeScene };
