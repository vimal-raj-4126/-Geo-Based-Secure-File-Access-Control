const express = require('express');
const AccessRequest = require('../models/AccessRequest');
const Document = require('../models/Document');
const AccessLog = require('../models/AccessLog');
const { protect, restrictTo } = require('../middleware/auth');
const { isWithinGeoFence } = require('../utils/geo');

const router = express.Router();

async function getApprovedRequest(userId, documentId) {
  return AccessRequest.findOne({
    user: userId,
    document: documentId,
    status: 'approved',
  }).lean();
}

router.get('/mine', protect, async (req, res) => {
  try {
    const requests = await AccessRequest.find({ user: req.user._id })
      .populate('document', 'title requiresRequest geoFence status')
      .sort({ updatedAt: -1 });
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, restrictTo('admin'), async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const requests = await AccessRequest.find(filter)
      .populate('user', 'name email')
      .populate('document', 'title requiresRequest geoFence')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:documentId', protect, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(400).json({ message: 'Admins do not need to request access' });
    }

    const { latitude, longitude, message = '' } = req.body;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ message: 'Current location is required to request access' });
    }

    const doc = await Document.findById(req.params.documentId);
    if (!doc || doc.status !== 'active') {
      return res.status(404).json({ message: 'Document not found' });
    }
    if (!doc.requiresRequest) {
      return res.status(400).json({ message: 'This document does not require access requests' });
    }

    const canSee =
      doc.isPublicToUsers ||
      doc.assignedUsers.some((u) => String(u) === String(req.user._id));
    if (!canSee) {
      return res.status(403).json({ message: 'You are not assigned to this document' });
    }

    const geo = isWithinGeoFence(latitude, longitude, doc.geoFence);
    if (!geo.allowed) {
      return res.status(403).json({
        message: 'You must be inside the document location to request access',
        distanceMeters: geo.distanceMeters,
        allowedRadiusMeters: geo.allowedRadiusMeters,
      });
    }

    let request = await AccessRequest.findOne({
      user: req.user._id,
      document: doc._id,
    });

    if (request?.status === 'approved') {
      return res.json({ request, message: 'Access already approved' });
    }

    if (request?.status === 'pending') {
      return res.json({ request, message: 'Access request already pending' });
    }

    if (request?.status === 'rejected') {
      request.status = 'pending';
      request.message = message || request.message;
      request.adminNote = '';
      request.reviewedBy = undefined;
      request.reviewedAt = undefined;
      request.userLocation = { latitude, longitude };
      await request.save();
    } else {
      request = await AccessRequest.create({
        user: req.user._id,
        document: doc._id,
        status: 'pending',
        message: message || 'Requesting access to secured document',
        userLocation: { latitude, longitude },
      });
    }

    await AccessLog.create({
      user: req.user._id,
      document: doc._id,
      action: 'access_request',
      allowed: false,
      viewed: false,
      userLocation: { latitude, longitude },
      distanceMeters: geo.distanceMeters,
      allowedRadiusMeters: geo.allowedRadiusMeters,
      message: 'User requested document access',
      userAgent: req.headers['user-agent'] || '',
      ip: req.ip,
    });

    const populated = await AccessRequest.findById(request._id)
      .populate('document', 'title requiresRequest')
      .populate('user', 'name email');

    res.status(201).json({ request: populated, message: 'Access request submitted' });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'Access request already exists' });
    }
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/review', protect, restrictTo('admin'), async (req, res) => {
  try {
    const { status, adminNote = '' } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    const request = await AccessRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });

    request.status = status;
    request.adminNote = adminNote;
    request.reviewedBy = req.user._id;
    request.reviewedAt = new Date();
    await request.save();

    await AccessLog.create({
      user: request.user,
      document: request.document,
      action: status === 'approved' ? 'access_approved' : 'access_rejected',
      allowed: status === 'approved',
      viewed: false,
      message:
        status === 'approved'
          ? 'Admin approved document access request'
          : 'Admin rejected document access request',
      userAgent: req.headers['user-agent'] || '',
      ip: req.ip,
    });

    const populated = await AccessRequest.findById(request._id)
      .populate('user', 'name email')
      .populate('document', 'title requiresRequest geoFence')
      .populate('reviewedBy', 'name email');

    res.json({ request: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = {
  router,
  getApprovedRequest,
};
