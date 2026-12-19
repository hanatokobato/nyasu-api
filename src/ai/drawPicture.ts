// The picture of a deck's scene: FLUX.1 schnell on Cloudflare Workers AI's
// free plan, through Cloudflare's REST API (SPEC-deck-image.md). Only the scene
// and the style words are sent.
import { randomInt } from 'crypto';
import sharp from 'sharp';

interface ImageSettings {
  url: string;
  model: string;
  token: string;
  perMinute: number;
}

// What the answer's image was, for the live check's report.
interface AnswerImage {
  format: string;
  width: number;
  height: number;
  bytes: number;
}

// What a picture call gave: the cover JPEG and what the answer held, the free
// Neurons used up (429), or a failure with a fixed reason a log line can show.
type Picture =
  | { kind: 'ok'; bytes: Buffer; answer: AnswerImage }
  | { kind: 'quota' }
  | { kind: 'failed'; reason: string };

// The answer's image as bytes with what sharp read in it, or a failure.
type AnswerBytes =
  | { kind: 'ok'; bytes: Buffer; format: string; width: number; height: number }
  | { kind: 'failed'; reason: string };

// The spec's default, until Bang picks the words from live samples
// (SPEC-deck-image.md, A6).
const STYLE =
  'Flat vector illustration, soft pastel colours, one centred subject, plain light background, no text.';
// Without a limit, a call that never answers would hold the queue for Node's
// default 300 s.
const ANSWER_WITHIN_MS = 30_000;
const MAX_BYTES = 5 * 1024 * 1024;
// Pictures show at most 80 px wide, so even a 3× screen has room to spare.
const COVER_SIZE = 512;
const COVER_QUALITY = 85;
// Any positive 32-bit integer: a new one for each call gives another picture.
const MAX_SEED = 2_147_483_647;

// All four settings, or nothing: the queue spaces picture calls by perMinute.
const imageSettings = (): ImageSettings | undefined => {
  const { AI_IMAGE_URL, AI_IMAGE_MODEL, AI_IMAGE_TOKEN, AI_IMAGE_PER_MINUTE } =
    process.env;
  const perMinute = Number(AI_IMAGE_PER_MINUTE);
  if (!AI_IMAGE_URL || !AI_IMAGE_MODEL || !AI_IMAGE_TOKEN || !(perMinute > 0))
    return undefined;
  return {
    url: AI_IMAGE_URL.replace(/\/?$/, '/'),
    model: AI_IMAGE_MODEL,
    token: AI_IMAGE_TOKEN,
    perMinute,
  };
};

// `result.image` from base64, refused with a fixed reason when it's missing,
// over 5 MB, or not something sharp reads as an image.
const imageFrom = async (body: unknown): Promise<AnswerBytes> => {
  const answer = (body ?? {}) as { result?: { image?: unknown } };
  const image = answer.result?.image;
  if (typeof image !== 'string' || !image)
    return { kind: 'failed', reason: 'picture answer has no image' };
  const bytes = Buffer.from(image, 'base64');
  if (bytes.length > MAX_BYTES)
    return { kind: 'failed', reason: 'picture answer is over 5 MB' };
  // sharp throws at once, rather than rejecting, on an empty buffer.
  const meta = await Promise.resolve()
    .then(() => sharp(bytes).metadata())
    .catch(() => undefined);
  if (!meta?.format || !meta.width || !meta.height)
    return { kind: 'failed', reason: 'picture answer is not an image' };
  const { format, width, height } = meta;
  return { kind: 'ok', bytes, format, width, height };
};

// A 512 × 512 JPEG, cropped to fill, at quality 85.
const toCover = async (bytes: Buffer): Promise<Buffer> =>
  sharp(bytes)
    .resize(COVER_SIZE, COVER_SIZE, { fit: 'cover' })
    .jpeg({ quality: COVER_QUALITY })
    .toBuffer();

// One call for the scene's picture. It answers with a failure rather than
// throwing: the caller needs only the reason. Nothing retries, least of all
// after a 429 (SPEC-deck-image.md). `style` replaces the style words for the
// live check alone.
const drawPicture = async (scene: string, style = STYLE): Promise<Picture> => {
  const settings = imageSettings();
  if (!settings) return { kind: 'failed', reason: 'picture not set up' };

  const response = await fetch(`${settings.url}${settings.model}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.token}`,
    },
    body: JSON.stringify({
      prompt: `${scene} ${style}`,
      seed: randomInt(1, MAX_SEED + 1),
    }),
    signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
  }).catch(() => undefined);
  if (!response)
    return { kind: 'failed', reason: 'picture call did not answer' };
  if (response.status === 429) return { kind: 'quota' };
  if (response.status !== 200)
    return {
      kind: 'failed',
      reason: `picture call answered ${response.status}`,
    };

  const body = await response.json().catch(() => undefined);
  if (body === undefined)
    return { kind: 'failed', reason: 'picture answer is not JSON' };
  const image = await imageFrom(body);
  if (image.kind === 'failed') return image;
  const cover = await toCover(image.bytes).catch(() => undefined);
  if (!cover)
    return { kind: 'failed', reason: 'picture answer is not an image' };
  const { format, width, height } = image;
  return {
    kind: 'ok',
    bytes: cover,
    answer: { format, width, height, bytes: image.bytes.length },
  };
};

export type { Picture };
export { STYLE, imageSettings, imageFrom, toCover, drawPicture };
