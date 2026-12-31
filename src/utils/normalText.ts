// Text compares in one Unicode form, trimmed, with each run of spaces as one,
// and ignoring capitals: a keyboard that types accents as separate marks, or a
// doubled space, doesn't make a new name or a new word (SPEC-deck-image.md,
// SPEC-repeated-word.md A3).
const normalText = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

// A word as it is compared: a phone types ’ where a keyboard types ', and
// "ice-cream" and "ice cream" are one word.
const wordKey = (value: unknown): string =>
  normalText(
    String(value ?? '')
      .replace(/[‘’]/g, "'")
      .replace(/[-\u2010\u2011]/g, ' ')
  );

// A sentence as it is compared (SPEC-write-sentence.md): capitals and the
// marks between words don't make it another sentence. Apostrophes do: its and
// it's are two words.
const sentenceKey = (value: unknown): string =>
  wordKey(String(value ?? '').replace(/[.,!?;:…"“”]/g, ' '));

// `part` in `sentence`, as whole words.
const holdsWords = (sentence: string, part: string): boolean => {
  const key = sentenceKey(part);
  return key !== '' && ` ${sentenceKey(sentence)} `.includes(` ${key} `);
};

export { holdsWords, normalText, sentenceKey, wordKey };
