// Merriam-Webster's Collegiate Dictionary API, for recordings of a word
// (SPEC-word-audio.md). Only the word leaves the server. The key travels in the
// lookup's URL, so no URL from here goes into a reason or a log line.

interface DictionarySettings {
  apiUrl: string;
  mediaUrl: string;
  apiKey: string;
}

// What a lookup gave: the recording's mp3, no recording of this exact word, or
// a failure with a fixed reason a log line can show.
type Recording =
  | { kind: 'found'; bytes: Buffer }
  | { kind: 'none' }
  | { kind: 'failed'; reason: string };

// The parts of an entry read here; Merriam-Webster sends much more.
interface Pronunciation {
  sound?: { audio?: unknown };
}
interface Entry {
  hwi?: { hw?: unknown; prs?: unknown };
  uros?: { ure?: unknown; prs?: unknown }[];
}

type FetchResponse = Awaited<ReturnType<typeof fetch>>;

// Ample for one small answer. Without a limit, a lookup that never answers
// would hold the queue for Node's default 300 s.
const ANSWER_WITHIN_MS = 30_000;
// A recording is a few KB; anything this large isn't one.
const MAX_FILE_BYTES = 1024 * 1024;

const withSlash = (url: string) => url.replace(/\/?$/, '/');

const dictionarySettings = (): DictionarySettings | undefined => {
  const { MW_API_URL, MW_MEDIA_URL, MW_API_KEY } = process.env;
  if (!MW_API_URL || !MW_MEDIA_URL || !MW_API_KEY) return undefined;
  return {
    apiUrl: withSlash(MW_API_URL),
    mediaUrl: withSlash(MW_MEDIA_URL),
    apiKey: MW_API_KEY,
  };
};

// Headwords and run-ons mark syllables with `*` (lug*gage).
const plain = (text: unknown) =>
  typeof text === 'string'
    ? text.replace(/\*/g, '').trim().toLowerCase()
    : undefined;

// A recording's name becomes part of a URL, so only a plain name counts.
const firstAudio = (prs: unknown): string | undefined => {
  if (!Array.isArray(prs)) return undefined;
  for (const pr of prs as Pronunciation[]) {
    const audio = pr?.sound?.audio;
    if (typeof audio === 'string' && /^[\w-]+$/.test(audio)) return audio;
  }
  return undefined;
};

// The first recording of a headword or run-on that is exactly the word, so
// customs never gets the recording of custom. A list of strings is
// Merriam-Webster's spelling suggestions: no entry for the word.
const recordingFor = (entries: unknown, word: string): string | undefined => {
  if (!Array.isArray(entries)) return undefined;
  const wanted = plain(word);
  for (const entry of entries as Entry[]) {
    if (typeof entry !== 'object' || entry === null) continue;
    if (plain(entry.hwi?.hw) === wanted) {
      const audio = firstAudio(entry.hwi?.prs);
      if (audio) return audio;
    }
    if (!Array.isArray(entry.uros)) continue;
    for (const uro of entry.uros) {
      if (plain(uro?.ure) !== wanted) continue;
      const audio = firstAudio(uro.prs);
      if (audio) return audio;
    }
  }
  return undefined;
};

// Merriam-Webster's folder rule (https://dictionaryapi.com/products/json): bix
// and gg have folders of their own, a name starting with a digit or
// punctuation sits in number, and any other in its first letter's folder.
const mediaPath = (audio: string): string => {
  let folder = audio.charAt(0).toLowerCase();
  if (audio.startsWith('bix')) folder = 'bix';
  else if (audio.startsWith('gg')) folder = 'gg';
  else if (!/^[a-z]/i.test(audio)) folder = 'number';
  return `${folder}/${audio}.mp3`;
};

// The body, or undefined when it holds more than `max` bytes.
const readUpTo = async (
  response: FetchResponse,
  max: number
): Promise<Buffer | undefined> => {
  if (Number(response.headers.get('content-length')) > max) {
    await response.body?.cancel();
    return undefined;
  }
  const reader = response.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Buffer[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    size += value.length;
    if (size > max) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(Buffer.from(value));
  }
};

const fetchWithin = (url: string) =>
  fetch(url, { signal: AbortSignal.timeout(ANSWER_WITHIN_MS) }).catch(
    () => undefined
  );

const failed = (reason: string): Recording => ({ kind: 'failed', reason });

// One lookup of the word, then the download of its recording. It answers with
// a failure rather than throwing: the caller needs only the reason.
const findRecording = async (word: string): Promise<Recording> => {
  const settings = dictionarySettings();
  if (!settings) return failed('dictionary not set up');

  const term = encodeURIComponent(word.trim());
  const key = encodeURIComponent(settings.apiKey);
  const lookup = await fetchWithin(`${settings.apiUrl}${term}?key=${key}`);
  if (!lookup) return failed('dictionary lookup did not answer');
  if (!lookup.ok) return failed(`dictionary lookup answered ${lookup.status}`);
  const entries = await lookup.json().catch(() => undefined);
  if (entries === undefined) return failed('dictionary lookup was not JSON');
  const audio = recordingFor(entries, word);
  if (!audio) return { kind: 'none' };

  const file = await fetchWithin(`${settings.mediaUrl}${mediaPath(audio)}`);
  if (!file) return failed('dictionary file did not answer');
  if (!file.ok) return failed(`dictionary file answered ${file.status}`);
  if (!(file.headers.get('content-type') ?? '').startsWith('audio/'))
    return failed('dictionary file is not audio');
  const bytes = await readUpTo(file, MAX_FILE_BYTES).catch(() => null);
  if (bytes === null) return failed('dictionary file did not answer');
  if (bytes === undefined) return failed('dictionary file is over 1 MB');
  if (!bytes.length) return failed('dictionary file is empty');
  return { kind: 'found', bytes };
};

export type { Recording };
export { dictionarySettings, recordingFor, mediaPath, findRecording };
