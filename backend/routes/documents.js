const express = require('express');
const fs = require('fs');
const Document = require('../models/Document');
const AccessLog = require('../models/AccessLog');
const { protect, restrictTo } = require('../middleware/auth');
const { upload, detectKind } = require('../middleware/upload');
const { isWithinGeoFence } = require('../utils/geo');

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

    const safe = docs.map((d) => {
      const obj = d.toObject();
      if (req.user.role !== 'admin') {
        obj.files = obj.files.map((f) => ({
          _id: f._id,
          originalName: f.originalName,
          mimetype: f.mimetype,
          size: f.size,
          kind: f.kind,
        }));
      }
      return obj;
    });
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
      obj.files = obj.files.map((f) => ({
        _id: f._id,
        originalName: f.originalName,
        mimetype: f.mimetype,
        size: f.size,
        kind: f.kind,
      }));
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
    const log = await AccessLog.create({
      user: req.user._id,
      document: doc._id,
      action: result.allowed ? 'check' : 'denied',
      viewed: false,
      allowed: result.allowed,
      userLocation: { latitude, longitude },
      distanceMeters: result.distanceMeters,
      allowedRadiusMeters: result.allowedRadiusMeters,
      message: result.allowed
        ? 'Inside geo-fence — document unlocked'
        : 'Outside geo-fence — document locked',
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
      allowed: result.allowed,
      distanceMeters: result.distanceMeters,
      allowedRadiusMeters: result.allowedRadiusMeters,
      geoFence: doc.geoFence,
      logId: log._id,
      status: result.allowed ? 'unlocked' : 'locked',
      message: log.message,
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
      await AccessLog.create({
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
      });
    }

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
