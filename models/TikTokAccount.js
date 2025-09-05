const mongoose = require('mongoose');

const tiktokAccountSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  displayName: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Club', 'Creator', 'Player', 'Media', 'League']
  },
  description: {
    type: String,
    trim: true
  },
  followers: {
    type: Number,
    default: 0
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  profileImage: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  priority: {
    type: Number,
    default: 0,
    min: 0,
    max: 10
  }
}, {
  timestamps: true
});

tiktokAccountSchema.index({ category: 1, priority: -1 });
tiktokAccountSchema.index({ isActive: 1, priority: -1 });

module.exports = mongoose.model('TikTokAccount', tiktokAccountSchema);
