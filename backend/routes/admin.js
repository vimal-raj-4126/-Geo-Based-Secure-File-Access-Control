const express = require('express');
const User = require('../models/User');
const Document = require('../models/Document');
const AccessLog = require('../models/AccessLog');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect, restrictTo('admin'));

router.get('/stats', async (_req, res) => {
  try {
    const [users, documents, views, denials, recentLogs] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Document.countDocuments({ status: 'active' }),
      AccessLog.countDocuments({ action: 'view', viewed: true }),
      AccessLog.countDocuments({ action: 'denied' }),
      AccessLog.find()
        .populate('user', 'name email')
        .populate('document', 'title')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    const last7 = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      const next = new Date(day);
      next.setDate(next.getDate() + 1);
      // eslint-disable-next-line no-await-in-loop
      const count = await AccessLog.countDocuments({
        action: 'view',
        createdAt: { $gte: day, $lt: next },
      });
      last7.push({
        date: day.toISOString().slice(0, 10),
        label: day.toLocaleDateString('en-US', { weekday: 'short' }),
        views: count,
      });
    }

    const accessByAction = await AccessLog.aggregate([
      { $group: { _id: '$action', count: { $sum: 1 } } },
    ]);

    res.json({
      cards: {
        users,
        documents,
        views,
        denials,
        activeAdmins: await User.countDocuments({ role: 'admin', isActive: true }),
      },
      viewsLast7Days: last7,
      accessByAction,
      recentLogs,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/access-logs', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 100);
    const { userId, documentId, action, viewed, search = '' } = req.query;

    const filter = {};
    if (userId) filter.user = userId;
    if (documentId) filter.document = documentId;
    if (action) filter.action = action;
    if (viewed === 'true') filter.viewed = true;
    if (viewed === 'false') filter.viewed = false;

    const q = String(search).trim();
    if (q) {
      const [users, docs] = await Promise.all([
        User.find({
          $or: [
            { name: { $regex: q, $options: 'i' } },
            { email: { $regex: q, $options: 'i' } },
          ],
        }).select('_id'),
        Document.find({ title: { $regex: q, $options: 'i' } }).select('_id'),
      ]);
      filter.$or = [
        { user: { $in: users.map((u) => u._id) } },
        { document: { $in: docs.map((d) => d._id) } },
        { message: { $regex: q, $options: 'i' } },
        { action: { $regex: q, $options: 'i' } },
      ];
    }

    const total = await AccessLog.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const logs = await AccessLog.find(filter)
      .populate('user', 'name email role')
      .populate('document', 'title geoFence')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      logs,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/reports', async (_req, res) => {
  try {
    const topDocuments = await AccessLog.aggregate([
      { $match: { action: 'view' } },
      { $group: { _id: '$document', views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]);

    const docs = await Document.find({
      _id: { $in: topDocuments.map((t) => t._id) },
    }).select('title viewCount geoFence');

    const enriched = topDocuments.map((t) => {
      const d = docs.find((x) => String(x._id) === String(t._id));
      return {
        documentId: t._id,
        title: d?.title || 'Deleted',
        views: t.views,
        location: d?.geoFence?.addressLabel || '',
      };
    });

    const activeUsers = await AccessLog.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: '$user', events: { $sum: 1 }, views: { $sum: { $cond: ['$viewed', 1, 0] } } } },
      { $sort: { events: -1 } },
      { $limit: 10 },
    ]);

    const userIds = activeUsers.map((u) => u._id);
    const users = await User.find({ _id: { $in: userIds } }).select('name email');

    res.json({
      topDocuments: enriched,
      mostActiveUsers: activeUsers.map((u) => {
        const user = users.find((x) => String(x._id) === String(u._id));
        return {
          userId: u._id,
          name: user?.name || 'Unknown',
          email: user?.email || '',
          events: u.events,
          views: u.views,
        };
      }),
      totals: {
        users: await User.countDocuments(),
        documents: await Document.countDocuments(),
        accessEvents: await AccessLog.countDocuments(),
        successfulViews: await AccessLog.countDocuments({ viewed: true }),
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
