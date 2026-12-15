// Gemini's voice model, through Gemini's own generateContent: its
// OpenAI-compatible endpoint has no speech route (SPEC-word-audio.md). Only the
// word is sent.

interface VoiceSettings {
  url: string;
  model: string;
  apiKey: string;
  perMinute: number;
}

// What a voice call gave: a WAV file, the free quota used up (429), or a
// failure with a fixed reason a log line can show.
type Voice =
  | { kind: 'ok'; bytes: Buffer }
  | { kind: 'quota' }
  | { kind: 'failed'; reason: string };

// The voice Bang chose (SPEC-word-audio.md, ruling 4).
const VOICE = 'Kore';
// Ample for one word: about 2.5 s on 2026-12-14. Without a limit, a call that
// never answers would hold the queue for Node's default 300 s.
const ANSWER_WITHIN_MS = 30_000;
// A word takes about a second; anything this long or large isn't one.
const MAX_SECONDS = 10;
const MAX_BYTES = 1024 * 1024;
// Gemini's raw PCM is 24 kHz, mono, 16-bit, when its type names no rate.
const PCM_RATE = 24_000;

// All four settings, or nothing: the queue spaces voice calls by perMinute.
const voiceSettings = (): VoiceSettings | undefined => {
  const { AI_VOICE_URL, AI_VOICE_MODEL, AI_VOICE_PER_MINUTE, AI_API_KEY } =
    process.env;
  const perMinute = Number(AI_VOICE_PER_MINUTE);
  if (!AI_VOICE_URL || !AI_VOICE_MODEL || !AI_API_KEY || !(perMinute > 0))
    return undefined;
  return {
    url: AI_VOICE_URL.replace(/\/?$/, '/'),
    model: AI_VOICE_MODEL,
    apiKey: AI_API_KEY,
    perMinute,
  };
};

// A 44-byte header that makes raw PCM (mono, 16-bit, little-endian, as
// Gemini sends it) a WAV file.
const wavHeader = (dataBytes: number, rate: number): Buffer => {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'latin1');
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write('WAVE', 8, 'latin1');
  header.write('fmt ', 12, 'latin1');
  header.writeUInt32LE(16, 16); // the fmt chunk's size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28); // bytes a second
  header.writeUInt16LE(2, 32); // bytes a sample
  header.writeUInt16LE(16, 34); // bits a sample
  header.write('data', 36, 'latin1');
  header.writeUInt32LE(dataBytes, 40);
  return header;
};

// Seconds of sound in a WAV, or undefined when its header can't be read.
const wavSeconds = (wav: Buffer): number | undefined => {
  if (
    wav.length < 12 ||
    wav.toString('latin1', 0, 4) !== 'RIFF' ||
    wav.toString('latin1', 8, 12) !== 'WAVE'
  )
    return undefined;
  let byteRate = 0;
  for (let at = 12; at + 8 <= wav.length; ) {
    const id = wav.toString('latin1', at, at + 4);
    const size = wav.readUInt32LE(at + 4);
    if (id === 'fmt ' && at + 20 <= wav.length)
      byteRate = wav.readUInt32LE(at + 16);
    if (id === 'data') {
      if (!byteRate) return undefined;
      // A streamed WAV may state more bytes than came: only those that came
      // count.
      return Math.min(size, wav.length - at - 8) / byteRate;
    }
    at += 8 + size + (size % 2); // chunks are padded to an even size
  }
  return undefined;
};

// The audio part of an answer as a WAV file: a WAV as it came, or raw PCM with
// a header added. Any other type, a header that can't be read, more than 10 s
// or more than 1 MB is refused, with a fixed reason.
const wavFrom = (part: unknown): { bytes: Buffer } | { refused: string } => {
  const inline = (
    part as { inlineData?: { mimeType?: unknown; data?: unknown } } | undefined
  )?.inlineData;
  if (typeof inline?.mimeType !== 'string' || typeof inline.data !== 'string')
    return { refused: 'voice answer has no audio' };
  const [type, ...params] = inline.mimeType
    .toLowerCase()
    .split(';')
    .map((p) => p.trim());
  const raw = Buffer.from(inline.data, 'base64');
  let wav: Buffer;
  if (type === 'audio/wav' || type === 'audio/x-wav') {
    wav = raw;
  } else if (type === 'audio/l16') {
    const rate =
      Number(params.find((p) => p.startsWith('rate='))?.slice(5)) || PCM_RATE;
    wav = Buffer.concat([wavHeader(raw.length, rate), raw]);
  } else {
    return { refused: 'voice answer is not WAV or PCM' };
  }
  if (wav.length > MAX_BYTES) return { refused: 'voice answer is over 1 MB' };
  const seconds = wavSeconds(wav);
  if (seconds === undefined)
    return { refused: 'voice answer is not a readable WAV' };
  if (seconds > MAX_SECONDS) return { refused: 'voice answer is over 10 s' };
  if (seconds === 0) return { refused: 'voice answer has no sound' };
  return { bytes: wav };
};

// One call for the word's audio, in the voice Kore. It answers with a failure
// rather than throwing: the caller needs only the reason. Nothing retries,
// least of all after a 429 (SPEC-word-audio.md).
const speakWord = async (word: string): Promise<Voice> => {
  const settings = voiceSettings();
  if (!settings) return { kind: 'failed', reason: 'voice not set up' };

  const response = await fetch(
    `${settings.url}models/${settings.model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': settings.apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: word.trim() }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
          },
        },
      }),
      signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
    }
  ).catch(() => undefined);
  if (!response) return { kind: 'failed', reason: 'voice call did not answer' };
  if (response.status === 429) return { kind: 'quota' };
  if (!response.ok)
    return { kind: 'failed', reason: `voice call answered ${response.status}` };

  const body = await response.json().catch(() => undefined);
  const parts: unknown = body?.candidates?.[0]?.content?.parts;
  const part = Array.isArray(parts)
    ? parts.find((p) => p?.inlineData)
    : undefined;
  const wav = wavFrom(part);
  if ('refused' in wav) return { kind: 'failed', reason: wav.refused };
  return { kind: 'ok', bytes: wav.bytes };
};

export type { Voice };
export { voiceSettings, wavFrom, speakWord };
