import mongoose, { Types } from 'mongoose';

// No document means reminders are off.
const reminderSchema = new mongoose.Schema({
  user_id: {
    type: Types.ObjectId,
    required: true,
  },
  enabled: {
    type: Boolean,
    required: true,
  },
  // The as_of of the /due list the last reminder came from.
  reminded_at: {
    type: Date,
    default: null,
  },
  reviewed_at: {
    type: Date,
    default: null,
  },
});

reminderSchema.index({ user_id: 1 }, { unique: true });

const Reminder = mongoose.model('Reminder', reminderSchema);

export { Reminder };
