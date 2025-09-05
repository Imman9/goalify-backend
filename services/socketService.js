const activeSpaces = new Map();
const userSockets = new Map();

const initializeSocket = (io) => {
  io.on('connection', (socket) => {

    socket.on('join-space', ({ spaceId, userId, userRole }) => {
      socket.join(spaceId);
      userSockets.set(userId, socket.id);
      
      if (!activeSpaces.has(spaceId)) {
        activeSpaces.set(spaceId, {
          participants: new Map(),
          host: null,
          speakers: new Set(),
          listeners: new Set()
        });
      }

      const space = activeSpaces.get(spaceId);
      space.participants.set(userId, { socketId: socket.id, role: userRole });
      
      if (userRole === 'host') {
        space.host = userId;
        space.speakers.add(userId);
      } else {
        space.listeners.add(userId);
      }

      socket.to(spaceId).emit('user-joined', { userId, userRole });
      socket.emit('space-state', {
        participants: Array.from(space.participants.keys()),
        speakers: Array.from(space.speakers),
        listeners: Array.from(space.listeners)
      });
    });

    socket.on('leave-space', ({ spaceId, userId }) => {
      socket.leave(spaceId);
      
      if (activeSpaces.has(spaceId)) {
        const space = activeSpaces.get(spaceId);
        space.participants.delete(userId);
        space.speakers.delete(userId);
        space.listeners.delete(userId);
        
        socket.to(spaceId).emit('user-left', { userId });
        
        if (space.participants.size === 0) {
          activeSpaces.delete(spaceId);
        }
      }
    });

    socket.on('promote-to-speaker', ({ spaceId, userId, targetUserId }) => {
      if (activeSpaces.has(spaceId)) {
        const space = activeSpaces.get(spaceId);
        if (space.host === userId) {
          space.listeners.delete(targetUserId);
          space.speakers.add(targetUserId);
          io.to(spaceId).emit('user-promoted', { userId: targetUserId });
        }
      }
    });

    socket.on('demote-to-listener', ({ spaceId, userId, targetUserId }) => {
      if (activeSpaces.has(spaceId)) {
        const space = activeSpaces.get(spaceId);
        if (space.host === userId) {
          space.speakers.delete(targetUserId);
          space.listeners.add(targetUserId);
          io.to(spaceId).emit('user-demoted', { userId: targetUserId });
        }
      }
    });

    socket.on('webrtc-offer', ({ spaceId, offer, targetUserId }) => {
      const targetSocketId = userSockets.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc-offer', { offer, fromUserId: socket.userId });
      }
    });

    socket.on('webrtc-answer', ({ spaceId, answer, targetUserId }) => {
      const targetSocketId = userSockets.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc-answer', { answer, fromUserId: socket.userId });
      }
    });

    socket.on('webrtc-ice-candidate', ({ spaceId, candidate, targetUserId }) => {
      const targetSocketId = userSockets.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc-ice-candidate', { candidate, fromUserId: socket.userId });
      }
    });

    socket.on('disconnect', () => {
      // Clean up user from all spaces
      for (const [spaceId, space] of activeSpaces) {
        for (const [userId, participant] of space.participants) {
          if (participant.socketId === socket.id) {
            space.participants.delete(userId);
            space.speakers.delete(userId);
            space.listeners.delete(userId);
            socket.to(spaceId).emit('user-left', { userId });
            break;
          }
        }
      }
    });
  });
};

module.exports = { initializeSocket };
