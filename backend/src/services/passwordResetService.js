import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

// No verified email sender is configured. Keep both public reset endpoints closed.
export const isResetDeliveryAvailable = () => false;

export const RESET_UNAVAILABLE_MESSAGE = 'Password reset is temporarily unavailable.';

export async function consumeResetToken(resetToken, newPassword) {
  if (!/^[a-f0-9]{64}$/i.test(resetToken) || typeof newPassword !== 'string' || newPassword.length < 8) {
    return null;
  }

  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // The token match and removal happen in one database operation, so a replay loses the race.
  return User.findOneAndUpdate(
    { resetPasswordToken: hashedToken, resetPasswordExpire: { $gt: new Date() } },
    {
      $set: { password: hashedPassword },
      $unset: { resetPasswordToken: 1, resetPasswordExpire: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  );
}
