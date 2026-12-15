import mongoose from 'mongoose';

// How many dictionary lookups the API made on one UTC day
// (SPEC-word-audio.md), kept here so that a restart doesn't start the day's
// count again.
const lookupCountSchema = new mongoose.Schema({
  day: {
    type: String,
    required: true,
  },
  count: {
    type: Number,
    required: true,
  },
});

lookupCountSchema.index({ day: 1 }, { unique: true });

const LookupCount = mongoose.model('LookupCount', lookupCountSchema);

export { LookupCount };
