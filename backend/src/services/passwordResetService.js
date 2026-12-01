import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { passwordResetEmail } from './passwordResetEmail.js';
import { createResetToken, hashResetToken, resetTokenPattern } from './resetTokens.js';
import { validNewPassword } from './passwordPolicy.js';

const resetFields = { resetPasswordToken: 1, resetPasswordExpire: 1 };
const acknowledged = { writeConcern: { w: 'majority' } };
const queryTimeout = { maxTimeMS: 5000 };

export async function requestPasswordReset(email, locale, config, send) {
  const { token, hash, expiresAt } = createResetToken(config.minutes);
  const account = await User.findOneAndUpdate({ email }, {
    $set: { resetPasswordToken: hash, resetPasswordExpire: expiresAt },
  }, { ...acknowledged, ...queryTimeout, projection: 'email' });
  if (!account) return;

  try {
    await send(passwordResetEmail({ to: account.email, locale, token, ...config }));
  } catch {
    // A failed send must not clear a different request's token.
    await User.updateOne({ _id: account._id, resetPasswordToken: hash }, {
      $unset: resetFields,
    }, { ...acknowledged, ...queryTimeout });
  }
}

export async function consumeResetToken(resetToken, newPassword) {
  if (typeof resetToken !== 'string' || !resetTokenPattern.test(resetToken) || !validNewPassword(newPassword)) {
    return null;
  }

  const hashedToken = hashResetToken(resetToken);
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // The token match and removal happen in one database operation, so a replay loses the race.
  return User.findOneAndUpdate(
    { resetPasswordToken: hashedToken, resetPasswordExpire: { $gt: new Date() } },
    {
      $set: { password: hashedPassword, sessionVersion: randomBytes(16).toString('hex') },
      $unset: resetFields,
    },
    { ...acknowledged, ...queryTimeout, projection: '_id', returnDocument: 'after', runValidators: true },
  );
}
