import mongoose, { Types } from 'mongoose';

// One learner's progress on the word of one skill, apart from their deck cards.
const skillLearningSchema = new mongoose.Schema({
  user_id: {
    type: Types.ObjectId,
    required: true,
  },
  // A key of SKILLS. One that has left the list is skipped.
  skill: {
    type: String,
    required: true,
  },
  level: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  next_review_at: {
    type: Date,
    required: true,
  },
  last_reviewed_at: {
    type: Date,
    default: null,
  },
  // The first right answer in the skill review; the skill never locks again.
  unlocked_at: {
    type: Date,
    default: null,
  },
});

skillLearningSchema.index({ user_id: 1, skill: 1 }, { unique: true });

const SkillLearning = mongoose.model('SkillLearning', skillLearningSchema);

export { SkillLearning };
