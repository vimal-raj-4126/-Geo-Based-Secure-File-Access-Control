const mongoose = require('mongoose');

const accessLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    action: {
      type: String,
      enum: ['check', 'view', 'download', 'denied'],
      required: true,
    },
    viewed: { type: Boolean, default: false },
    allowed: { type: Boolean, default: false },
    userLocation: {
      latitude: Number,
      longitude: Number,
    },
    distanceMeters: Number,
    allowedRadiusMeters: Number,
    message: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    ip: { type: String, default: '' },
  },
  { timestamps: true }
);

accessLogSchema.index({ document: 1, createdAt: -1 });
accessLogSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('AccessLog', accessLogSchema);
