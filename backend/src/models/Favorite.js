import mongoose from 'mongoose';

const Schema = mongoose.Schema;

const FavoriteSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    praxis: { type: Schema.Types.ObjectId, ref: 'Praxis', required: true },
  },
  { timestamps: true }
);

FavoriteSchema.index({ user: 1, praxis: 1 }, { unique: true });

const Favorite = mongoose.model('Favorite', FavoriteSchema);

export default Favorite;
