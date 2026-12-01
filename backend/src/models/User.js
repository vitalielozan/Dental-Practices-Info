import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createResetToken } from '../services/resetTokens.js';

const Schema = mongoose.Schema;

const UserSchema = new Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    profileImageUrl: { type: String, default: null },
    role: { type: String, enum: ['dentist', 'patient'], default: 'dentist' },
    resetPasswordToken: { type: String, default: null, select: false },
    resetPasswordExpire: { type: Date, default: null, select: false },
    sessionVersion: { type: String, select: false },
  },
  { timestamps: true },
);

UserSchema.index({ resetPasswordToken: 1 }, {
  unique: true,
  partialFilterExpression: { resetPasswordToken: { $type: 'string' } },
});

UserSchema.set('toJSON', {
  transform: (_document, value) => {
    delete value.password;
    delete value.resetPasswordToken;
    delete value.resetPasswordExpire;
    delete value.sessionVersion;
    delete value.__v;
    return value;
  },
});

UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

UserSchema.methods.generateResetToken = function () {
  const { token, hash, expiresAt } = createResetToken();
  this.resetPasswordToken = hash;
  this.resetPasswordExpire = expiresAt;
  return token;
};

const User = mongoose.model('User', UserSchema);

export default User;
