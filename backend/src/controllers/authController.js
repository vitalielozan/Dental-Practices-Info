import { randomBytes } from 'node:crypto';
import User from '../models/User.js';
import { serializeOwnUser } from '../services/userSerializer.js';
import { RESET_UNAVAILABLE_MESSAGE, isResetDeliveryAvailable, consumeResetToken } from '../services/passwordResetService.js';
import { hasOnlyFields, isObjectId, sameId } from '../middleware/authorization.js';
import { cookieMatchesSession, createSession, revokePresentedSessions } from '../services/sessionService.js';
import { clearRefreshCookie, readRefreshCookie, writeRefreshCookie } from '../middleware/sessionCookies.js';

async function establishSession(req, res, user, status) {
  await revokePresentedSessions(readRefreshCookie(req));
  const session = await createSession(user);
  writeRefreshCookie(res, session);
  return res.status(status).json({ id: user._id, user: serializeOwnUser(user), token: session.token });
}

// register
export async function registerUser(req, res) {
  if (!hasOnlyFields(req.body, ['fullName', 'email', 'password', 'profileImageUrl', 'role'])) {
    return res.status(400).json({ message: 'Invalid registration fields' });
  }
  const {
    fullName,
    email,
    password,
    profileImageUrl,
    role = 'patient',
  } = req.body;

  if (typeof fullName !== 'string' || !fullName.trim() ||
    typeof email !== 'string' || !email.trim() ||
    typeof password !== 'string' || !password ||
    !['patient', 'dentist'].includes(role) ||
    (profileImageUrl !== undefined && profileImageUrl !== null && typeof profileImageUrl !== 'string')) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email alredy in use' });
    }
    const user = await User.create({
      fullName,
      email,
      password,
      profileImageUrl,
      role,
    });
    await establishSession(req, res, user, 201);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error registering user' });
  }
}

// login
export async function loginUser(req, res) {
  if (!hasOnlyFields(req.body, ['email', 'password'])) {
    return res.status(400).json({ message: 'Invalid login fields' });
  }
  const { email, password } = req.body;

  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    const user = await User.findOne({ email }).select('+password +sessionVersion');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    await establishSession(req, res, user, 200);
  } catch (error) {
    res.status(500).json({ message: 'Error login user' });
  }
}

// edit user
export async function editUser(req, res) {
  if (!hasOnlyFields(req.body, ['userId', 'oldPassword', 'newPassword'])) {
    return res.status(400).json({ message: 'Invalid password update fields' });
  }
  const { userId, oldPassword, newPassword } = req.body;
  if (userId !== undefined && !isObjectId(userId)) {
    return res.status(400).json({ message: 'Invalid identifier' });
  }
  if (userId !== undefined && !sameId(userId, req.user._id)) {
    return res.status(403).json({ message: 'Not authorized for this account' });
  }
  if (typeof oldPassword !== 'string' || !oldPassword || typeof newPassword !== 'string' || !newPassword) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long' });
  }
  try {
    const user = await User.findById(req.user._id).select('+password +resetPasswordToken +resetPasswordExpire +sessionVersion');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid curent password' });
    }
    const clearCookie = await cookieMatchesSession(readRefreshCookie(req), req.authSessionId);
    // Include the observed version in the password write so concurrent changes cannot overwrite it.
    user.$where = { sessionVersion: user.sessionVersion ?? null };
    user.sessionVersion = randomBytes(16).toString('hex');
    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save({ w: 'majority' });
    if (clearCookie) clearRefreshCookie(res);
    res.status(200).json({
      message: 'Password updated successfully',
      user: serializeOwnUser(user),
    });
  } catch (error) {
    if (error.name === 'DocumentNotFoundError' || error.name === 'VersionError') {
      return res.status(409).json({ message: 'Account changed during password update' });
    }
    res
      .status(500)
      .json({ message: 'Error edit password' });
  }
}

// update image
export async function updateProfileImage(req, res) {
  if (!hasOnlyFields(req.body, ['userId', 'profileImageUrl'])) {
    return res.status(400).json({ message: 'Invalid image update fields' });
  }
  const { userId, profileImageUrl } = req.body;

  if (userId !== undefined && !isObjectId(userId)) {
    return res.status(400).json({ message: 'Invalid identifier' });
  }
  if (userId !== undefined && !sameId(userId, req.user._id)) {
    return res.status(403).json({ message: 'Not authorized for this account' });
  }
  if (typeof profileImageUrl !== 'string' || !profileImageUrl.trim()) {
    return res
      .status(400)
      .json({ message: 'Image URL is required' });
  }
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.profileImageUrl = profileImageUrl;
    await user.save();

    res.status(200).json({
      message: 'Profile image updated successfully',
      user: serializeOwnUser(user),
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error updating profile image' });
  }
}

// get user
export async function getUserInfo(req, res) {
  try {
    res.status(200).json(serializeOwnUser(req.user));
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error getting user' });
  }
}

// delete user
export async function deleteUser(req, res) {
  const { id } = req.params;
  if (!sameId(id, req.user._id)) {
    return res.status(403).json({ message: 'Not authorized for this account' });
  }
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const clearCookie = await cookieMatchesSession(readRefreshCookie(req), req.authSessionId);
    await user.deleteOne({ writeConcern: { w: 'majority' } });
    if (clearCookie) clearRefreshCookie(res);
    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error deleting user' });
  }
}

// forgot password
export async function forgotPassword(req, res) {
  // Never look up an address or issue a token until verified email delivery exists.
  // The same response is returned for known and unknown addresses.
  return res.status(503).json({ message: RESET_UNAVAILABLE_MESSAGE });
}

// reset password
export async function resetPassword(req, res) {
  if (!isResetDeliveryAvailable()) {
    return res.status(503).json({ message: RESET_UNAVAILABLE_MESSAGE });
  }
  const { resetToken, newPassword } = req.body;

  if (!resetToken || !newPassword) {
    return res
      .status(400)
      .json({ message: 'Reset token and new password are required' });
  }

  try {
    const user = await consumeResetToken(resetToken, newPassword);

    if (!user) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired reset token' });
    }

    res.status(200).json({
      message: 'Password reset successfully',
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error resetting password' });
  }
}
