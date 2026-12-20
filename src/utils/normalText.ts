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

export { normalText };
