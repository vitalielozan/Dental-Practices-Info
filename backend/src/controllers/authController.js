import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import crypto from 'crypto';
import User from '../models/User.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
};

// register
export async function registerUser(req, res) {
  const {
    fullName,
    email,
    password,
    profileImageUrl,
    role = 'patient',
  } = req.body;

  if (!fullName || !email || !password) {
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
    res.status(201).json({
      id: user._id,
      user,
      token: generateToken(user._id),
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error registering user', error: error.message });
  }
}

// login
export async function loginUser(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    res.status(200).json({
      id: user._id,
      user,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: 'Error login user', error: error.message });
  }
}

// edit user
export async function editUser(req, res) {
  const { userId, oldPassword, newPassword } = req.body;
  if (!userId || !oldPassword || !newPassword) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid curent password' });
    }
    user.password = newPassword;
    await user.save();
    const token = generateToken(user._id);
    res.status(200).json({
      message: 'Password updated successfully',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        password: user.password,
        profileImageUrl: user.profileImageUrl,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error edit password', error: error.message });
  }
}

// update image
export async function updateProfileImage(req, res) {
  const { userId, profileImageUrl } = req.body;

  if (!userId || !profileImageUrl) {
    return res
      .status(400)
      .json({ message: 'UserId and image URL are required' });
  }
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.profileImageUrl = profileImageUrl;
    await user.save();

    res.status(200).json({
      message: 'Profile image updated successfully',
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        password: user.password,
        profileImageUrl: user.profileImageUrl,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error updating profile image', error: error.message });
  }
}

// get user
export async function getUserInfo(req, res) {
  try {
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(400).json({ message: 'User not found!' });
    }
    res.status(200).json(user);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error geting users', error: error.message });
  }
}

// delete user
export async function deleteUser(req, res) {
  const { id } = req.params;
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    await user.deleteOne();
    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error deleting user', error: error.message });
  }
}

// forgot password
export async function forgotPassword(req, res) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const resetToken = user.generateResetToken();
    await user.save();

    // In a real application, you would send this token via email
    // For now, we return it so the frontend can use it
    res.status(200).json({
      message: 'Password reset token generated successfully',
      resetToken,
      userId: user._id,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error generating reset token', error: error.message });
  }
}

// reset password
export async function resetPassword(req, res) {
  const { resetToken, newPassword } = req.body;

  if (!resetToken || !newPassword) {
    return res
      .status(400)
      .json({ message: 'Reset token and new password are required' });
  }

  try {
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired reset token' });
    }

    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();

    const token = generateToken(user._id);
    res.status(200).json({
      message: 'Password reset successfully',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        profileImageUrl: user.profileImageUrl,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error resetting password', error: error.message });
  }
}
