import mongoose, { InferSchemaType, Types } from 'mongoose';

// A learner's story of the day (SPEC-daily-story.md): one row for each learner,
// and the next day's story takes its place.
const dailyStorySchema = new mongoose.Schema(
  {
    user_id: {
      type: Types.ObjectId,
      required: true,
    },
    // The date in Vietnam, YYYY-MM-DD: see studyDay.
    day: {
      type: String,
      required: true,
    },
    // The partner when the story was written. Null: Nyasu.
    hero_id: {
      type: Number,
      default: null,
    },
    sentences: [
      {
        _id: false,
        parts: [
          {
            _id: false,
            text: {
              type: String,
              required: true,
            },
            // On one of the learner's words.
            card_id: {
              type: String,
            },
          },
        ],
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
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

dailyStorySchema.index({ user_id: 1 }, { unique: true });

export type DailyStoryRow = InferSchemaType<typeof dailyStorySchema>;

const DailyStory = mongoose.model(
  'DailyStory',
  dailyStorySchema,
  'dailystories'
);

export { DailyStory };
