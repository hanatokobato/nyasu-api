import mongoose from 'mongoose';

// One AI explanation per card text: see cacheKey in ai/translateCard.ts.
const translationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
    },
    word: {
      type: String,
      required: true,
    },
    ipa: {
      type: String,
      required: true,
    },
    meaning_vi: {
      type: String,
      required: true,
    },
    example_en: {
      type: String,
      required: true,
    },
    example_vi: {
      type: String,
      required: true,
    },
    extra_example_en: {
      type: String,
      required: true,
    },
    extra_example_vi: {
      type: String,
      required: true,
    },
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

translationSchema.index({ key: 1 }, { unique: true });

const Translation = mongoose.model('Translation', translationSchema);

export { Translation };
