const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserCredentials = require('../models/UserCredentials');
const UserProfile = require('../models/UserProfile');
const { generateUserId } = require('../utils/idGenerator');

const signToken = (creds, rememberMe = false) => {
  const expiresIn = rememberMe ? '7d' : process.env.JWT_EXPIRES_IN || '24h';
  return jwt.sign(
    {
      userId: creds.userId,
      userType: creds.userType,
      tokenVersion: creds.tokenVersion,
    },
    process.env.JWT_SECRET,
    { expiresIn }
  );
};

const formatUserResponse = (creds, profile) => ({
  userId: creds.userId,
  userType: creds.userType,
  role: creds.userType === 'A' ? 'admin' : 'customer',
  loginStatus: creds.loginStatus,
  mustChangePassword: creds.mustChangePassword,
  lastLoginAt: creds.lastLoginAt,
  firstName: profile?.firstName || '',
  lastName: profile?.lastName || '',
  fullName: profile ? `${profile.firstName} ${profile.lastName}`.trim() : creds.userId,
  dateOfBirth: profile?.dateOfBirth || null,
  gender: profile?.gender || '',
  street: profile?.street || '',
  location: profile?.location || '',
  city: profile?.city || '',
  state: profile?.state || '',
  pincode: profile?.pincode || '',
  mobileNo: profile?.mobileNo || '',
  emailId: profile?.emailId || '',
});

const register = async (req, res, next) => {
  try {
    const data = req.body;
    const emailLower = data.emailId.toLowerCase();

    const existingEmail = await UserProfile.findOne({ emailId: emailLower });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const userId = await generateUserId(data.firstName);
    const hashedPassword = await bcrypt.hash(data.password, 10);

    const creds = await UserCredentials.create({
      userId,
      password: hashedPassword,
      userType: 'C',
      loginStatus: 1,
      lastLoginAt: new Date(),
    });

    const profile = await UserProfile.create({
      userId,
      firstName: data.firstName,
      lastName: data.lastName,
      dateOfBirth: new Date(data.dateOfBirth),
      gender: data.gender,
      street: data.street,
      location: data.location,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      mobileNo: data.mobileNo,
      emailId: emailLower,
    });

    const token = signToken(creds);
    res.status(201).json({
      success: true,
      message: `Registration successful! Your generated User ID is ${userId}.`,
      token,
      user: formatUserResponse(creds, profile),
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { identifier, password, rememberMe } = req.body;
    const trimmed = identifier.trim();

    let creds = null;
    let profile = null;

    if (trimmed.includes('@')) {
      profile = await UserProfile.findOne({ emailId: trimmed.toLowerCase() });
      if (profile) {
        creds = await UserCredentials.findOne({ userId: profile.userId }).select('+password');
      }
    } else {
      creds = await UserCredentials.findOne({ userId: trimmed.toUpperCase() }).select('+password');
      if (creds) {
        profile = await UserProfile.findOne({ userId: creds.userId });
      }
    }

    if (!creds) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Email / User ID or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, creds.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Email / User ID or password.',
      });
    }

    creds.loginStatus = 1;
    creds.lastLoginAt = new Date();
    await creds.save();

    const token = signToken(creds, Boolean(rememberMe));
    res.json({
      success: true,
      message: `Welcome back, ${profile?.firstName || creds.userId}!`,
      token,
      user: formatUserResponse(creds, profile),
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await UserCredentials.findOneAndUpdate(
      { userId: req.user.userId },
      { $set: { loginStatus: 0 }, $inc: { tokenVersion: 1 } }
    );
    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const creds = await UserCredentials.findOne({ userId: req.user.userId });
    const profile = await UserProfile.findOne({ userId: req.user.userId });
    if (!creds) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({
      success: true,
      user: formatUserResponse(creds, profile),
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const creds = await UserCredentials.findOne({ userId: req.user.userId }).select('+password');
    if (!creds) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, creds.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from the current password.',
      });
    }

    creds.password = await bcrypt.hash(newPassword, 10);
    creds.mustChangePassword = false;
    await creds.save();

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const data = req.body;
    const profile = await UserProfile.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          firstName: data.firstName,
          lastName: data.lastName,
          dateOfBirth: new Date(data.dateOfBirth),
          gender: data.gender,
          street: data.street,
          location: data.location,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          mobileNo: data.mobileNo,
        },
      },
      { new: true, runValidators: true }
    );
    const creds = await UserCredentials.findOne({ userId: req.user.userId });
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: formatUserResponse(creds, profile),
    });
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const emailLower = req.body.emailId.toLowerCase();
    const profile = await UserProfile.findOne({ emailId: emailLower });

    // Always return generic success message to prevent email enumeration
    const genericMessage =
      'If an account exists with that email address, password reset instructions have been generated.';

    if (!profile) {
      return res.json({ success: true, message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    await UserCredentials.findOneAndUpdate(
      { userId: profile.userId },
      {
        $set: {
          passwordResetToken: hashedToken,
          passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000),
        },
      }
    );

    const responsePayload = {
      success: true,
      message: genericMessage,
    };

    // In non-production dev mode, return resetToken so developers can test without an SMTP server
    if (process.env.NODE_ENV !== 'production') {
      responsePayload.devResetToken = rawToken;
    }

    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const creds = await UserCredentials.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!creds) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    creds.password = await bcrypt.hash(newPassword, 10);
    creds.mustChangePassword = false;
    creds.passwordResetToken = null;
    creds.passwordResetExpires = null;
    creds.tokenVersion += 1; // Invalidate all existing sessions
    await creds.save();

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  changePassword,
  updateProfile,
  forgotPassword,
  resetPassword,
};
