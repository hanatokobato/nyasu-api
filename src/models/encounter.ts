import mongoose, { HydratedDocument, InferSchemaType, Types } from 'mongoose';
import { POKEMON } from '../pokedex/pokemon';

// The wild Pokémon of one learner's Vietnam day (studyDay). One still
// uncaught after its day has run away.
const encounterSchema = new mongoose.Schema({
  user_id: {
    type: Types.ObjectId,
    required: true,
  },
  day: {
    type: String,
    required: true,
  },
  pokemon_id: {
    type: Number,
    required: true,
    enum: POKEMON.map((pokemon) => pokemon.id),
  },
  caught_at: {
    type: Date,
    default: null,
  },
  shiny: {
    type: Boolean,
    default: false,
  },
});

encounterSchema.index({ user_id: 1, day: 1 }, { unique: true });

const Encounter = mongoose.model('Encounter', encounterSchema);

export type EncounterDoc = HydratedDocument<
  InferSchemaType<typeof encounterSchema>
>;

export { Encounter };
