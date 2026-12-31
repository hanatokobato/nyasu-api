import { LevelSentence, sentencesKey, wordText } from '../ai/levelSentences';
import { CardDoc } from '../models/card';
import { LevelSentences } from '../models/levelSentences';

// The level whose review shows the first of a word's sentences. Before it, the
// learner meets the word in the card's own example.
const FIRST_LEVEL = 2;

// The saved sentences by key. A failed read is only logged: the review then
// shows the cards' own examples.
const savedSentences = async (
  keys: string[]
): Promise<Map<string, LevelSentence[]>> => {
  if (keys.length === 0) return new Map();
  try {
    const rows = await LevelSentences.find({ key: { $in: keys } }).lean();
    return new Map(rows.map(({ key, sentences }) => [key, sentences]));
  } catch (err) {
    console.error(err);
    return new Map();
  }
};

// The cards of a review as JSON, in the same order, each with the sentence of
// its level in place of its example (SPEC-new-sentence.md). A word without
// sentences keeps its own example. The cards themselves are not changed.
const withLevelExamples = async (
  learned: { card: CardDoc; level: number }[]
): Promise<object[]> => {
  const keyOf = ({ card }: { card: CardDoc }) => sentencesKey(wordText(card));
  const saved = await savedSentences(
    learned.filter(({ level }) => level >= FIRST_LEVEL).map(keyOf)
  );
  return learned.map(({ card, level }) => {
    const json = card.toJSON();
    const example =
      level >= FIRST_LEVEL && saved.get(keyOf({ card }))?.[level - FIRST_LEVEL];
    return example ? { ...json, fields: { ...json.fields, example } } : json;
  });
};

export { withLevelExamples };
