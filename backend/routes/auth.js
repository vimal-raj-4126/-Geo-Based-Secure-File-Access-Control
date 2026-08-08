const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const AccessLog = require('../models/AccessLog');
const { signToken, protect } = require('../middleware/auth');

const router = express.Router();

function validate(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    return false;
  }
  return true;
}

async function logActivity(req, userId, action, message, extras = {}) {
  try {
    await AccessLog.create({
      user: userId,
      action,
      message,
      allowed: extras.allowed !== false,
      viewed: false,
      userAgent: req.headers['user-agent'] || '',
      ip: req.ip,
      ...extras,
    });
  } catch (err) {
    console.error('Activity log failed:', err.message);
  }
}

router.post(
  '/signup',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 3 }).withMessage('Password must be at least 3 characters'),
  ],
  async (req, res) => {
    try {
      if (!validate(req, res)) return;
      const { name, email, password, phone, organization } = req.body;
      const exists = await User.findOne({ email: email.toLowerCase() });
      if (exists) {
        return res.status(409).json({ message: 'Email already registered' });
      }
      const user = await User.create({
        name,
        email,
        password,
        phone: phone || '',
        organization: organization || '',
        role: 'user',
      });
      await logActivity(req, user._id, 'signup', 'User account created', { allowed: true });
      const token = signToken(user);
      res.status(201).json({ token, user: user.toSafeJSON() });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Signup failed' });
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    try {
      if (!validate(req, res)) return;
      const { email, password } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      if (!user.isActive) {
        return res.status(403).json({ message: 'Account has been deactivated' });
      }
      if (req.body.requireAdmin && user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin credentials required' });
      }
      user.lastLogin = new Date();
      await user.save();
      await logActivity(req, user._id, 'login', `${user.role === 'admin' ? 'Admin' : 'User'} signed in`, {
        allowed: true,
      });
      const token = signToken(user);
      res.json({ token, user: user.toSafeJSON() });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Login failed' });
    }
  }
);

router.get('/me', protect, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('phone').optional().isString(),
    body('organization').optional().isString(),
  ],
  async (req, res) => {
    try {
      if (!validate(req, res)) return;
      const { name, phone, organization } = req.body;
      if (name !== undefined) req.user.name = name;
      if (phone !== undefined) req.user.phone = phone;
      if (organization !== undefined) req.user.organization = organization;
      await req.user.save();
      await logActivity(req, req.user._id, 'profile_update', 'Profile details updated', { allowed: true });
      res.json({ user: req.user.toSafeJSON() });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Profile update failed' });
    }
  }
);

router.put(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 3 }).withMessage('New password must be at least 3 characters'),
  ],
  async (req, res) => {
    try {
      if (!validate(req, res)) return;
      const ok = await req.user.comparePassword(req.body.currentPassword);
      if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
      req.user.password = req.body.newPassword;
      await req.user.save();
      await logActivity(req, req.user._id, 'password_update', 'Password changed', { allowed: true });
      res.json({ message: 'Password updated successfully' });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Password update failed' });
    }
  }
);

router.put('/location', protect, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ message: 'Valid latitude and longitude required' });
    }
    req.user.lastKnownLocation = {
      latitude,
      longitude,
      updatedAt: new Date(),
    };
    await req.user.save();

    const recent = await AccessLog.findOne({
      user: req.user._id,
      action: 'location_update',
    })
      .sort({ createdAt: -1 })
      .lean();
    if (!recent || Date.now() - new Date(recent.createdAt).getTime() >= 30000) {
      await logActivity(req, req.user._id, 'location_update', 'Location updated', {
        allowed: true,
        userLocation: { latitude, longitude },
      });
    }

    res.json({ location: req.user.lastKnownLocation });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Location update failed' });
  }
});

module.exports = router;
