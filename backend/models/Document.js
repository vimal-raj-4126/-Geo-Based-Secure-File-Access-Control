const mongoose = require('mongoose');

const textBoxSchema = new mongoose.Schema(
  {
    title: { type: String, default: 'Note' },
    content: { type: String, default: '' },
  },
  { _id: true }
);

const fileSchema = new mongoose.Schema(
  {
    originalName: String,
    filename: String,
    mimetype: String,
    size: Number,
    path: String,
    kind: {
      type: String,
      enum: ['pdf', 'word', 'excel', 'image', 'text', 'other'],
      default: 'other',
    },
  },
  { _id: true }
);

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isPublicToUsers: { type: Boolean, default: true },
    requiresRequest: { type: Boolean, default: false },
    files: [fileSchema],
    textBoxes: [textBoxSchema],
    geoFence: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      addressLabel: { type: String, default: '' },
      radiusValue: { type: Number, required: true, min: 0 },
      radiusUnit: { type: String, enum: ['KM', 'M', 'CM'], default: 'M' },
    },
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
