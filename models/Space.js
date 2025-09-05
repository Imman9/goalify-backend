const mongoose = require('mongoose');

const spaceSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  hostId: {
    type: String,
    required: true
  },
  hostName: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  category: {
    type: String,
    enum: ['Football', 'Sports', 'General', 'News', 'Discussion'],
    default: 'Football'
  },
  participantCount: {
    type: Number,
    default: 0
  },
  maxParticipants: {
    type: Number,
    default: 100
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  endedAt: {
    type: Date
  },
  speakers: [{
    userId: String,
    userName: String,
    joinedAt: { type: Date, default: Date.now }
  }],
  listeners: [{
    userId: String,
    userName: String,
    joinedAt: { type: Date, default: Date.now }
  }],
  tags: [String],
  language: {
    type: String,
    default: 'en'
  }
}, {
  timestamps: true
});

// Index for better query performance
spaceSchema.index({ isActive: 1, isPublic: 1 });
spaceSchema.index({ hostId: 1 });
spaceSchema.index({ startedAt: -1 });

module.exports = mongoose.model('Space', spaceSchema);
