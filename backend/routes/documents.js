const express = require('express');
const fs = require('fs');
const Document = require('../models/Document');
const AccessLog = require('../models/AccessLog');
const AccessRequest = require('../models/AccessRequest');
const { protect, restrictTo } = require('../middleware/auth');
const { upload, detectKind } = require('../middleware/upload');
const { isWithinGeoFence } = require('../utils/geo');
const { getApprovedRequest } = require('./accessRequests');

const router = express.Router();

function parseJsonField(value, fallback) {
  if (value == null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function parseBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return value === true || value === 'true' || value === '1' || value === 'on';
}

async function getRequestStatus(userId, documentId) {
  const request = await AccessRequest.findOne({ user: userId, document: documentId }).lean();
  return request?.status || null;
}

async function userCanViewContent(user, doc) {
  if (user.role === 'admin') return { ok: true, requestStatus: 'approved' };
  if (!doc.requiresRequest) return { ok: true, requestStatus: null };
  const approved = await getApprovedRequest(user._id, doc._id);
  const requestStatus = approved ? 'approved' : await getRequestStatus(user._id, doc._id);
  return { ok: !!approved, requestStatus: requestStatus || 'none' };
}

router.get('/', protect, async (req, res) => {
  try {
    let filter = { status: 'active' };
    if (req.user.role !== 'admin') {
      filter = {
        status: 'active',
        $or: [{ isPublicToUsers: true }, { assignedUsers: req.user._id }],
      };
    }
    const docs = await Document.find(filter)
      .populate('uploadedBy', 'name email')
      .populate('assignedUsers', 'name email')
      .sort({ createdAt: -1 });

    const safe = await Promise.all(
      docs.map(async (d) => {
        const obj = d.toObject();
        if (req.user.role !== 'admin') {
          const access = await userCanViewContent(req.user, d);
          obj.requestStatus = access.requestStatus;
          obj.accessApproved = access.ok;
          if (!access.ok && d.requiresRequest) {
            obj.files = [];
            obj.textBoxes = [];
            obj.fileCount = d.files?.length || 0;
          } else {
            obj.files = obj.files.map((f) => ({
              _id: f._id,
              originalName: f.originalName,
              mimetype: f.mimetype,
              size: f.size,
              kind: f.kind,
            }));
            obj.fileCount = obj.files.length;
          }
        } else {
          obj.fileCount = obj.files?.length || 0;
        }
        return obj;
      })
    );
    res.json({ documents: safe });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('uploadedBy', 'name email')
      .populate('assignedUsers', 'name email');
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    if (req.user.role !== 'admin') {
      const allowed =
        doc.isPublicToUsers ||
        doc.assignedUsers.some((u) => String(u._id) === String(req.user._id));
      if (!allowed) return res.status(403).json({ message: 'Access denied' });
    }

    const obj = doc.toObject();
    if (req.user.role !== 'admin') {
      const access = await userCanViewContent(req.user, doc);
      obj.requestStatus = access.requestStatus;
      obj.accessApproved = access.ok;
      if (!access.ok && doc.requiresRequest) {
        obj.files = [];
        obj.textBoxes = [];
        obj.fileCount = doc.files?.length || 0;
      } else {
        obj.files = obj.files.map((f) => ({
          _id: f._id,
          originalName: f.originalName,
          mimetype: f.mimetype,
          size: f.size,
          kind: f.kind,
        }));
        obj.fileCount = obj.files.length;
      }
    }
    res.json({ document: obj });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post(
  '/',
  protect,
  restrictTo('admin'),
  upload.array('files', 20),
  async (req, res) => {
    try {
      const {
        title,
        description,
        latitude,
        longitude,
        addressLabel,
        radiusValue,
        radiusUnit,
        isPublicToUsers,
        requiresRequest,
        assignedUsers,
        textBoxes,
      } = req.body;

      if (!title || latitude == null || longitude == null || radiusValue == null) {
        return res.status(400).json({
          message: 'Title, location coordinates, and radius are required',
        });
      }

      const files = (req.files || []).map((f) => ({
        originalName: f.originalname,
        filename: f.filename,
        mimetype: f.mimetype,
        size: f.size,
        path: f.path,
        kind: detectKind(f.mimetype, f.originalname),
      }));

      const doc = await Document.create({
        title,
        description: description || '',
        uploadedBy: req.user._id,
        assignedUsers: parseJsonField(assignedUsers, []),
        isPublicToUsers: isPublicToUsers !== 'false' && isPublicToUsers !== false,
        requiresRequest: parseBool(requiresRequest, false),
        files,
        textBoxes: parseJsonField(textBoxes, []),
        geoFence: {
          latitude: Number(latitude),
          longitude: Number(longitude),
          addressLabel: addressLabel || '',
          radiusValue: Number(radiusValue),
          radiusUnit: (radiusUnit || 'M').toUpperCase(),
        },
      });

      const populated = await Document.findById(doc._id)
        .populate('uploadedBy', 'name email')
        .populate('assignedUsers', 'name email');
      res.status(201).json({ document: populated });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

router.put('/:id', protect, restrictTo('admin'), upload.array('files', 20), async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const {
      title,
      description,
      latitude,
      longitude,
      addressLabel,
      radiusValue,
      radiusUnit,
      isPublicToUsers,
      requiresRequest,
      assignedUsers,
      textBoxes,
      status,
      removeFileIds,
    } = req.body;

    if (title !== undefined) doc.title = title;
    if (description !== undefined) doc.description = description;
    if (status !== undefined) doc.status = status;
    if (isPublicToUsers !== undefined) {
      doc.isPublicToUsers = isPublicToUsers !== 'false' && isPublicToUsers !== false;
    }
    if (requiresRequest !== undefined) {
      doc.requiresRequest = parseBool(requiresRequest, doc.requiresRequest);
    }
    if (assignedUsers !== undefined) doc.assignedUsers = parseJsonField(assignedUsers, []);
    if (textBoxes !== undefined) doc.textBoxes = parseJsonField(textBoxes, doc.textBoxes);

    if (latitude != null && longitude != null) {
      doc.geoFence.latitude = Number(latitude);
      doc.geoFence.longitude = Number(longitude);
    }
    if (addressLabel !== undefined) doc.geoFence.addressLabel = addressLabel;
    if (radiusValue != null) doc.geoFence.radiusValue = Number(radiusValue);
    if (radiusUnit) doc.geoFence.radiusUnit = radiusUnit.toUpperCase();

    const toRemove = parseJsonField(removeFileIds, []);
    if (toRemove.length) {
      doc.files = doc.files.filter((f) => {
        if (toRemove.includes(String(f._id))) {
          if (f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
          return false;
        }
        return true;
      });
    }

    if (req.files?.length) {
      const newFiles = req.files.map((f) => ({
        originalName: f.originalname,
        filename: f.filename,
        mimetype: f.mimetype,
        size: f.size,
        path: f.path,
        kind: detectKind(f.mimetype, f.originalname),
      }));
      doc.files.push(...newFiles);
    }

    await doc.save();
    const populated = await Document.findById(doc._id)
      .populate('uploadedBy', 'name email')
      .populate('assignedUsers', 'name email');
    res.json({ document: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, restrictTo('admin'), async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    doc.files.forEach((f) => {
      if (f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
    });
    await AccessLog.deleteMany({ document: doc._id });
    await doc.deleteOne();
    res.json({ message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

async function maybeCreateAccessLog(payload) {
  const recent = await AccessLog.findOne({
    user: payload.user,
    document: payload.document,
    action: payload.action,
    allowed: payload.allowed,
  })
    .sort({ createdAt: -1 })
    .lean();

  if (recent && Date.now() - new Date(recent.createdAt).getTime() < 20000) {
    return recent;
  }
  return AccessLog.create(payload);
}

router.post('/:id/check-access', protect, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ message: 'Current location coordinates are required' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc || doc.status !== 'active') {
      return res.status(404).json({ message: 'Document not found' });
    }

    const result = isWithinGeoFence(latitude, longitude, doc.geoFence);
    const access = await userCanViewContent(req.user, doc);

    let allowed = result.allowed;
    let message = result.allowed
      ? 'Inside geo-fence — document unlocked'
      : 'Outside geo-fence — document locked';
    let status = result.allowed ? 'unlocked' : 'locked';

    if (result.allowed && doc.requiresRequest && req.user.role !== 'admin' && !access.ok) {
      allowed = false;
      status = 'needs_approval';
      if (access.requestStatus === 'pending') {
        message = 'Inside location — waiting for admin approval';
      } else if (access.requestStatus === 'rejected') {
        message = 'Inside location — access request was rejected';
      } else {
        message = 'Inside location — request admin approval to open this file';
      }
    }

    const log = await maybeCreateAccessLog({
      user: req.user._id,
      document: doc._id,
      action: allowed ? 'check' : 'denied',
      viewed: false,
      allowed,
      userLocation: { latitude, longitude },
      distanceMeters: result.distanceMeters,
      allowedRadiusMeters: result.allowedRadiusMeters,
      message,
      userAgent: req.headers['user-agent'] || '',
      ip: req.ip,
    });

    req.user.lastKnownLocation = {
      latitude,
      longitude,
      updatedAt: new Date(),
    };
    await req.user.save();

    res.json({
      allowed,
      distanceMeters: result.distanceMeters,
      allowedRadiusMeters: result.allowedRadiusMeters,
      geoFence: doc.geoFence,
      logId: log._id,
      status,
      message,
      requiresRequest: !!doc.requiresRequest,
      requestStatus: access.requestStatus,
      insideFence: result.allowed,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/view', protect, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ message: 'Current location coordinates are required' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc || doc.status !== 'active') {
      return res.status(404).json({ message: 'Document not found' });
    }

    const result = isWithinGeoFence(latitude, longitude, doc.geoFence);
    if (!result.allowed && req.user.role !== 'admin') {
      await maybeCreateAccessLog({
        user: req.user._id,
        document: doc._id,
        action: 'denied',
        viewed: false,
        allowed: false,
        userLocation: { latitude, longitude },
        distanceMeters: result.distanceMeters,
        allowedRadiusMeters: result.allowedRadiusMeters,
        message: 'View denied — outside geo-fence',
        userAgent: req.headers['user-agent'] || '',
        ip: req.ip,
      });
      return res.status(403).json({
        allowed: false,
        status: 'locked',
        message: 'You must be inside the allowed location to open this document',
        distanceMeters: result.distanceMeters,
        allowedRadiusMeters: result.allowedRadiusMeters,
        requiresRequest: !!doc.requiresRequest,
      });
    }

    const access = await userCanViewContent(req.user, doc);
    if (!access.ok) {
      await maybeCreateAccessLog({
        user: req.user._id,
        document: doc._id,
        action: 'denied',
        viewed: false,
        allowed: false,
        userLocation: { latitude, longitude },
        distanceMeters: result.distanceMeters,
        allowedRadiusMeters: result.allowedRadiusMeters,
        message: 'View denied — admin approval required',
        userAgent: req.headers['user-agent'] || '',
        ip: req.ip,
      });
      return res.status(403).json({
        allowed: false,
        status: 'needs_approval',
        message:
          access.requestStatus === 'pending'
            ? 'Your access request is pending admin approval'
            : access.requestStatus === 'rejected'
              ? 'Your access request was rejected by admin'
              : 'Request admin approval before opening this document',
        distanceMeters: result.distanceMeters,
        allowedRadiusMeters: result.allowedRadiusMeters,
        requiresRequest: true,
        requestStatus: access.requestStatus,
        insideFence: true,
      });
    }

    const recentView = await AccessLog.findOne({
      user: req.user._id,
      document: doc._id,
      action: 'view',
      viewed: true,
    })
      .sort({ createdAt: -1 })
      .lean();
    const isFreshView =
      !recentView || Date.now() - new Date(recentView.createdAt).getTime() >= 20000;

    if (isFreshView) {
      doc.viewCount += 1;
      await doc.save();
      await AccessLog.create({
        user: req.user._id,
        document: doc._id,
        action: 'view',
        viewed: true,
        allowed: true,
        userLocation: { latitude, longitude },
        distanceMeters: result.distanceMeters,
        allowedRadiusMeters: result.allowedRadiusMeters,
        message: 'Document viewed',
        userAgent: req.headers['user-agent'] || '',
        ip: req.ip,
      });
    }

    req.user.lastKnownLocation = {
      latitude,
      longitude,
      updatedAt: new Date(),
    };
    await req.user.save();

    const files = doc.files.map((f) => ({
      _id: f._id,
      originalName: f.originalName,
      mimetype: f.mimetype,
      size: f.size,
      kind: f.kind,
      url: `/api/documents/${doc._id}/files/${f._id}`,
    }));

    res.json({
      allowed: true,
      status: 'unlocked',
      document: {
        _id: doc._id,
        title: doc.title,
        description: doc.description,
        textBoxes: doc.textBoxes,
        files,
        geoFence: doc.geoFence,
      },
      distanceMeters: result.distanceMeters,
      allowedRadiusMeters: result.allowedRadiusMeters,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/files/:fileId', protect, async (req, res) => {
  try {
    const { latitude, longitude } = req.query;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const file = doc.files.id(req.params.fileId);
    if (!file || !file.path || !fs.existsSync(file.path)) {
      return res.status(404).json({ message: 'File not found' });
    }

    if (req.user.role !== 'admin') {
      const lat = Number(latitude);
      const lng = Number(longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        return res.status(400).json({ message: 'Location required to access file' });
      }
      const result = isWithinGeoFence(lat, lng, doc.geoFence);
      if (!result.allowed) {
        return res.status(403).json({ message: 'Outside geo-fence' });
      }
      const access = await userCanViewContent(req.user, doc);
      if (!access.ok) {
        return res.status(403).json({ message: 'Admin approval required to access this file' });
      }
    }

    res.setHeader('Content-Type', file.mimetype);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(file.originalName)}"`
    );
    fs.createReadStream(file.path).pipe(res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
