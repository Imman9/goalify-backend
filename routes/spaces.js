const express = require('express');
const router = express.Router();
const Space = require('../models/Space');
const { v4: uuidv4 } = require('uuid');
const { adminAuth } = require('../middleware/auth');

// Middleware to check if the user is the host of the space
const hostAuth = async (req, res, next) => {
  try {
    const { spaceId } = req.params;
    const { hostId } = req.body;

    if (!hostId) {
      return res.status(400).json({ success: false, error: 'Host ID is required' });
    }

    const space = await Space.findOne({ id: spaceId, isActive: true });

    if (!space) {
      return res.status(404).json({ success: false, error: 'Space not found' });
    }

    if (space.hostId !== hostId) {
      return res.status(403).json({ success: false, error: 'Only the host can perform this action' });
    }

    req.space = space; // Pass the space to the next handler
    next();
  } catch (error) {
    console.error('Host auth error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// GET /api/spaces - Get all active spaces
router.get('/', async (req, res) => {
  try {
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Database query timeout')), 10000)
    );

    const spaces = await Promise.race([
      Space.find({ isActive: true, isPublic: true }).sort({ startedAt: -1 }).limit(20),
      timeoutPromise
    ]);
    
    res.json({
      success: true,
      spaces: spaces || []
    });
  } catch (error) {
    console.error('❌ Error fetching spaces:', error.message);
    // Return empty array instead of error to prevent app crashes
    res.status(500).json({
      success: false,
      error: 'Failed to fetch spaces',
      spaces: [] // Keep empty array to prevent client crashes
    });
  }
});

// Get space by ID
router.get('/:spaceId', async (req, res) => {
  try {
    const space = await Space.findOne({ 
      id: req.params.spaceId, 
      isActive: true 
    });
    
    if (!space) {
      return res.status(404).json({ error: 'Space not found' });
    }
    
    res.json({ space });
  } catch (error) {
    console.error('Error fetching space:', error);
    res.status(500).json({ error: 'Failed to fetch space' });
  }
});

// Create new space (Admin only)
router.post('/create', adminAuth, async (req, res) => {
  try {
    const { 
      title, 
      description, 
      hostId, 
      hostName, 
      isPublic = true, 
      category = 'Football',
      maxParticipants = 100,
      tags = []
    } = req.body;

    if (!title || !hostId || !hostName) {
      return res.status(400).json({ 
        error: 'Title, hostId, and hostName are required' 
      });
    }

    const spaceId = uuidv4();
    
    const newSpace = new Space({
      id: spaceId,
      title,
      description,
      hostId,
      hostName,
      isPublic,
      category,
      maxParticipants,
      tags,
      speakers: [{ userId: hostId, userName: hostName }],
      listeners: [],
      isActive: true,
      startedAt: new Date(),
      participantCount: 1
    });

    await newSpace.save();

    // Notify all clients about new space
    const io = req.app.get('io');
    io.emit('space-created', { space: newSpace });

    res.status(201).json({ 
      success: true, 
      space: newSpace,
      spaceId 
    });
  } catch (error) {
    console.error('Error creating space:', error);
    res.status(500).json({ error: 'Failed to create space' });
  }
});

// Join space
router.post('/:spaceId/join', async (req, res) => {
  try {
    const { userId, userName } = req.body;
    const { spaceId } = req.params;

    if (!userId || !userName) {
      return res.status(400).json({ 
        error: 'userId and userName are required' 
      });
    }

    const space = await Space.findOne({ id: spaceId, isActive: true });
    
    if (!space) {
      return res.status(404).json({ error: 'Space not found' });
    }

    if (space.participantCount >= space.maxParticipants) {
      return res.status(400).json({ error: 'Space is full' });
    }

    // Check if user is already in the space
    const isAlreadyListener = space.listeners.some(l => l.userId === userId);
    const isAlreadySpeaker = space.speakers.some(s => s.userId === userId);

    if (!isAlreadyListener && !isAlreadySpeaker) {
      // Add as listener by default
      space.listeners.push({ userId, userName });
      space.participantCount = space.speakers.length + space.listeners.length;
      await space.save();

      // Notify space participants
      const io = req.app.get('io');
      io.to(spaceId).emit('user-joined-space', { 
        userId, 
        userName, 
        role: 'listener',
        participantCount: space.participantCount
      });
    }

    res.json({ 
      success: true, 
      space,
      userRole: isAlreadySpeaker ? 'speaker' : 'listener'
    });
  } catch (error) {
    console.error('Error joining space:', error);
    res.status(500).json({ error: 'Failed to join space' });
  }
});

// Leave space
router.post('/:spaceId/leave', async (req, res) => {
  try {
    const { userId } = req.body;
    const { spaceId } = req.params;

    const space = await Space.findOne({ id: spaceId, isActive: true });
    
    if (!space) {
      return res.status(404).json({ error: 'Space not found' });
    }

    // Remove user from speakers or listeners
    space.speakers = space.speakers.filter(s => s.userId !== userId);
    space.listeners = space.listeners.filter(l => l.userId !== userId);
    space.participantCount = space.speakers.length + space.listeners.length;

    // If host leaves, end the space
    if (space.hostId === userId) {
      space.isActive = false;
      space.endedAt = new Date();
    }

    await space.save();

    // Notify space participants
    const io = req.app.get('io');
    io.to(spaceId).emit('user-left-space', { 
      userId,
      participantCount: space.participantCount,
      spaceEnded: !space.isActive
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error leaving space:', error);
    res.status(500).json({ error: 'Failed to leave space' });
  }
});

// Promote user to speaker (Host only)
router.post('/:spaceId/promote', hostAuth, async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const { spaceId } = req.params;
    const { space } = req; // Get space from hostAuth middleware

    // Find user in listeners and move to speakers
    const listenerIndex = space.listeners.findIndex(l => l.userId === targetUserId);
    if (listenerIndex > -1) {
      const user = space.listeners[listenerIndex];
      space.listeners.splice(listenerIndex, 1);
      space.speakers.push(user);
      await space.save();

      // Notify space participants
      const io = req.app.get('io');
      io.to(spaceId).emit('user-promoted-to-speaker', { 
        userId: targetUserId,
        userName: user.userName
      });

      res.json({ success: true });
    } else {
      res.status(400).json({ error: 'User not found in listeners' });
    }
  } catch (error) {
    console.error('Error promoting user:', error);
    res.status(500).json({ error: 'Failed to promote user' });
  }
});

// Demote user to listener (Host only)
router.post('/:spaceId/demote', hostAuth, async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const { spaceId } = req.params;
    const { space } = req; // Get space from hostAuth middleware
    const { hostId } = space;

    // Cannot demote the host
    if (targetUserId === hostId) {
      return res.status(400).json({ error: 'Cannot demote the host' });
    }

    // Find user in speakers and move to listeners
    const speakerIndex = space.speakers.findIndex(s => s.userId === targetUserId);
    if (speakerIndex > -1) {
      const user = space.speakers[speakerIndex];
      space.speakers.splice(speakerIndex, 1);
      space.listeners.push(user);
      await space.save();

      // Notify space participants
      const io = req.app.get('io');
      io.to(spaceId).emit('user-demoted-to-listener', { 
        userId: targetUserId,
        userName: user.userName
      });

      res.json({ success: true });
    } else {
      res.status(400).json({ error: 'User not found in speakers' });
    }
  } catch (error) {
    console.error('Error demoting user:', error);
    res.status(500).json({ error: 'Failed to demote user' });
  }
});

// End space (Host only)
router.post('/:spaceId/end', hostAuth, async (req, res) => {
  try {
    const { spaceId } = req.params;
    const { space } = req; // Get space from hostAuth middleware

    space.isActive = false;
    space.endedAt = new Date();
    await space.save();

    // Notify all participants
    const io = req.app.get('io');
    io.to(spaceId).emit('space-ended', { spaceId });

    res.json({ success: true });
  } catch (error) {
    console.error('Error ending space:', error);
    res.status(500).json({ error: 'Failed to end space' });
  }
});

// Get spaces by host (Admin only)
router.get('/host/:hostId', adminAuth, async (req, res) => {
  try {
    const { hostId } = req.params;
    const spaces = await Space.find({ hostId }).sort({ startedAt: -1 });
    
    res.json({ spaces });
  } catch (error) {
    console.error('Error fetching host spaces:', error);
    res.status(500).json({ error: 'Failed to fetch host spaces' });
  }
});

module.exports = router;
