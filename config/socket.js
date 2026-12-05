const { Server } = require('socket.io');
const { env } = require('./env');
const logger = require('../utils/logger');

let io = null;

function initSocket(httpServer) {
  if (io) return io;
  io = new Server(httpServer, {
    cors: { origin: env.cors.origins, credentials: true },
    pingTimeout: 30000,
    pingInterval: 25000,
  });

  const chat = io.of('/chat');
  const meetings = io.of('/meetings');
  const ai = io.of('/ai');
  const payments = io.of('/payments');

  chat.on('connection', (socket) => {
    socket.on('group:join', ({ groupId }) => { if (groupId) socket.join(`group:${groupId}`); });
    socket.on('group:leave', ({ groupId }) => { if (groupId) socket.leave(`group:${groupId}`); });
    socket.on('message:send', (payload) => {
      if (payload?.groupId) socket.to(`group:${payload.groupId}`).emit('message:new', payload);
    });
    socket.on('typing:start', ({ groupId, name }) => {
      if (groupId) socket.to(`group:${groupId}`).emit('typing:start', { name });
    });
    socket.on('typing:stop', ({ groupId }) => {
      if (groupId) socket.to(`group:${groupId}`).emit('typing:stop', {});
    });
    socket.on('disconnect', () => {});
  });

  meetings.on('connection', (socket) => {
    socket.on('user:subscribe', ({ userId }) => {
      if (userId) socket.join(`user:${userId}`);
    });
    socket.on('meeting:subscribe', ({ meetingId }) => {
      if (meetingId) socket.join(`meeting:${meetingId}`);
    });
    socket.on('meeting:unsubscribe', ({ meetingId }) => {
      if (meetingId) socket.leave(`meeting:${meetingId}`);
    });
    socket.on('disconnect', () => {});
  });

  ai.on('connection', (socket) => {
    socket.on('user:subscribe', ({ userId }) => { if (userId) socket.join(`user:${userId}`); });
    socket.on('disconnect', () => {});
  });

  payments.on('connection', (socket) => {
    socket.on('user:subscribe', ({ userId }) => { if (userId) socket.join(`user:${userId}`); });
    socket.on('disconnect', () => {});
  });

  logger.info('Socket.io initialized');
  return io;
}

function getIO() {
  return io;
}

function getNamespace(name) {
  return io ? io.of(name) : null;
}

module.exports = { initSocket, getIO, getNamespace };