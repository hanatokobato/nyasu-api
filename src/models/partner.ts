import mongoose, { HydratedDocument, InferSchemaType, Types } from 'mongoose';
import { POKEMON } from '../pokedex/pokemon';

const growthSchema = new mongoose.Schema(
  {
    // Toward the next form.
    points: { type: Number, default: 0 },
    // All the words studied together, earlier forms included.
    words: { type: Number, default: 0 },
  },
  { _id: false }
);

const evolutionSchema = new mongoose.Schema(
  {
    from_id: { type: Number, required: true },
    pokemon_id: { type: Number, required: true },
    evolved_at: { type: Date, required: true },
  },
  { _id: false }
);

// One document per learner, so an evolution, which changes the partner, its
// growth and the Pokédex, is a single update.
const partnerSchema = new mongoose.Schema({
  user_id: {
    type: Types.ObjectId,
    required: true,
  },
  // The current partner.
  pokemon_id: {
    type: Number,
    required: true,
    enum: POKEMON.map((pokemon) => pokemon.id),
  },
  // By Pokémon id, for each one that has been the partner.
  growth: {
    type: Map,
    of: growthSchema,
    default: {},
  },
  evolutions: [evolutionSchema],
});

partnerSchema.index({ user_id: 1 }, { unique: true });

const Partner = mongoose.model('Partner', partnerSchema);

export type PartnerDoc = HydratedDocument<
  InferSchemaType<typeof partnerSchema>
>;

export { Partner };
