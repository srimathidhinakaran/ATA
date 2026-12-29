const jwt = require('jsonwebtoken');
const UserCredentials = require('../models/UserCredentials');
const UserProfile = require('../models/UserProfile');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token missing.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const creds = await UserCredentials.findOne({ userId: decoded.userId });
    if (!creds) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    if (creds.tokenVersion !== decoded.tokenVersion) {
      return res.status(401).json({
        success: false,
        message: 'Session expired or logged out. Please log in again.',
      });
    }

    const profile = await UserProfile.findOne({ userId: creds.userId }).lean();
    req.user = {
      userId: creds.userId,
      userType: creds.userType,
      role: creds.userType === 'A' ? 'admin' : 'customer',
      mustChangePassword: creds.mustChangePassword,
      firstName: profile?.firstName || creds.userId,
      lastName: profile?.lastName || '',
      emailId: profile?.emailId || '',
      mobileNo: profile?.mobileNo || '',
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.',
    });
  }
};

const authorize = (...allowedTypes) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    if (!allowedTypes.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize };
