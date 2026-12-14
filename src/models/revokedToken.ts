import mongoose from 'mongoose';

// Tokens ended by logout. protect refuses them until they would have expired
// anyway, which is when MongoDB deletes the entry.
const revokedTokenSchema = new mongoose.Schema({
  token_hash: {
    type: String,
    required: true,
  },
  expires_at: {
    type: Date,
    required: true,
  },
});

revokedTokenSchema.index({ token_hash: 1 }, { unique: true });
revokedTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const RevokedToken = mongoose.model('RevokedToken', revokedTokenSchema);

export { RevokedToken };
