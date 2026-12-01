import mongoose from 'mongoose';

const usedToken = new mongoose.Schema({
  hash: { type: String, required: true },
  rotatedAt: { type: Date, required: true },
}, { _id: false });

const sessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: String, required: true },
  refreshHash: { type: String, required: true },
  used: { type: [usedToken], default: [] },
  rotationCount: { type: Number, default: 0 },
  createdAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
}, { versionKey: false, writeConcern: { w: 'majority' } });

sessionSchema.index({ refreshHash: 1 }, { unique: true });
sessionSchema.index({ 'used.hash': 1 });
sessionSchema.index({ user: 1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Session', sessionSchema);
