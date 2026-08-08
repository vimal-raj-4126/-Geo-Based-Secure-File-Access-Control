const mongoose = require('mongoose');

const accessRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    message: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    userLocation: {
      latitude: Number,
      longitude: Number,
    },
  },
  { timestamps: true }
);

accessRequestSchema.index({ user: 1, document: 1 }, { unique: true });
accessRequestSchema.index({ document: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('AccessRequest', accessRequestSchema);
