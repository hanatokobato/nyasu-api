import mongoose from 'mongoose';

// The sentences the AI wrote for a word, for its reviews at levels 2 to 5
// (SPEC-new-sentence.md). One row per word and meaning: see sentencesKey in
// ai/levelSentences.ts.
const levelSentencesSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
    },
    word: {
      type: String,
      required: true,
    },
    meaning: {
      type: String,
      required: true,
    },
    // The word is in **marks**, as in a card's example.
    sentences: [
      {
        _id: false,
        sentence: {
          type: String,
          required: true,
        },
        translate: {
          type: String,
          required: true,
        },
      },
    ],
    model: {
      type: String,
      required: true,
    },
    prompt_version: {
      type: Number,
      required: true,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

levelSentencesSchema.index({ key: 1 }, { unique: true });

const LevelSentences = mongoose.model(
  'LevelSentences',
  levelSentencesSchema,
  'levelsentences'
);

export { LevelSentences };
