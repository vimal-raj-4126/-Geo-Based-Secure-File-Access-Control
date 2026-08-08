const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Document = require('../models/Document');
const AccessLog = require('../models/AccessLog');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect, restrictTo('admin'));

router.get('/', async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 3 }).withMessage('Password must be at least 3 characters'),
    body('role').optional().isIn(['user', 'admin']),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }
      const { name, email, password, role, phone, organization, isActive } = req.body;
      if (await User.findOne({ email: email.toLowerCase() })) {
        return res.status(409).json({ message: 'Email already exists' });
      }
      const user = await User.create({
        name,
        email,
        password,
        role: role || 'user',
        phone: phone || '',
        organization: organization || '',
        isActive: isActive !== false,
      });
      res.status(201).json({ user: user.toSafeJSON() });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

router.post(
  '/admins',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 3 }).withMessage('Password must be at least 3 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }
      const { name, email, password, phone, organization, isActive } = req.body;
      if (await User.findOne({ email: email.toLowerCase() })) {
        return res.status(409).json({ message: 'Email already exists' });
      }
      const user = await User.create({
        name,
        email,
        password,
        role: 'admin',
        phone: phone || '',
        organization: organization || '',
        isActive: isActive !== false,
      });
      res.status(201).json({ user: user.toSafeJSON() });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

router.put('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { name, email, role, phone, organization, isActive, password } = req.body;
    if (name !== undefined) user.name = name;
    if (email !== undefined) {
      const clash = await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } });
      if (clash) return res.status(409).json({ message: 'Email already in use' });
      user.email = email;
    }
    if (role !== undefined) user.role = role;
    if (phone !== undefined) user.phone = phone;
    if (organization !== undefined) user.organization = organization;
    if (isActive !== undefined) user.isActive = isActive;
    if (password) user.password = password;
    await user.save();
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'Cannot delete your own admin account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/activity', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const { search = '', action, viewed } = req.query;

    const filter = { user: req.params.id };
    if (action) filter.action = action;
    if (viewed === 'true') filter.viewed = true;
    if (viewed === 'false') filter.viewed = false;

    const q = String(search).trim();
    if (q) {
      const docs = await Document.find({
        title: { $regex: q, $options: 'i' },
      }).select('_id');
      const docIds = docs.map((d) => d._id);
      filter.$or = [
        { document: { $in: docIds } },
        { message: { $regex: q, $options: 'i' } },
        { action: { $regex: q, $options: 'i' } },
      ];
    }

    const total = await AccessLog.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const logs = await AccessLog.find(filter)
      .populate('document', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const [totalEvents, viewedCount, deniedCount, latestView] = await Promise.all([
      AccessLog.countDocuments({ user: req.params.id }),
      AccessLog.countDocuments({ user: req.params.id, viewed: true }),
      AccessLog.countDocuments({ user: req.params.id, action: 'denied' }),
      AccessLog.findOne({ user: req.params.id, viewed: true })
        .sort({ createdAt: -1 })
        .populate('document', 'title')
        .lean(),
    ]);

    res.json({
      logs,
      pagination: { page, limit, total, totalPages },
      summary: { totalEvents, viewedCount, deniedCount, latestView },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
