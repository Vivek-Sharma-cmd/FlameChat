const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

// Health check endpoint
app.get('/health', (req, res) => {
  res.send({ status: 'ok', onlineCount: io.engine.clientsCount });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for dev / simple deployment
    methods: ['GET', 'POST']
  }
});

// Queues for matchmaking
// Structure: { socketId: string, socket: Socket, tags: string[], mode: 'text' | 'video' }
const queues = {
  text: [],
  video: []
};

// Map to track active matches
// Key: socketId, Value: { peerId: string, roomId: string, mode: 'text' | 'video' }
const activeMatches = new Map();

// Helper to broadcast stats to everyone not currently in an active match
function broadcastStats() {
  const totalOnline = io.engine.clientsCount;
  const inChat = activeMatches.size;
  const inQueue = queues.text.length + queues.video.length;

  io.emit('stats-update', {
    totalOnline,
    inQueue,
    inChat: Math.floor(inChat / 2) // matched pairs
  });
}

// Helper to handle clean disconnection of a match
function handleDisconnect(socket) {
  const socketId = socket.id;

  // 1. Remove from queues if they were waiting
  removeFromQueue(socketId);

  // 2. If in active match, notify the peer
  const match = activeMatches.get(socketId);
  if (match) {
    const peerId = match.peerId;
    const roomId = match.roomId;

    // Notify the other peer
    io.to(peerId).emit('peer-left', { reason: 'disconnected' });

    // Clean up active matches map
    activeMatches.delete(socketId);
    activeMatches.delete(peerId);

    // Make the peer leave the socket room
    const peerSocket = io.sockets.sockets.get(peerId);
    if (peerSocket) {
      peerSocket.leave(roomId);
    }
  }

  socket.leave(match?.roomId);
  broadcastStats();
}

function removeFromQueue(socketId) {
  queues.text = queues.text.filter(user => user.socketId !== socketId);
  queues.video = queues.video.filter(user => user.socketId !== socketId);
}

// Matchmaking Logic
function findMatch(socket, mode, tags = [], userDetails = {}) {
  const socketId = socket.id;

  // Ensure user is not already in queue or active match
  removeFromQueue(socketId);
  if (activeMatches.has(socketId)) {
    handleDisconnect(socket);
  }

  const queue = queues[mode];

  // Look for a peer
  let matchedPeer = null;

  if (tags && tags.length > 0) {
    // Attempt interest-based matchmaking first
    const cleanTags = tags.map(t => t.toLowerCase().trim());
    
    // Find first user who shares at least one tag
    const index = queue.findIndex(peer => {
      return peer.tags.some(peerTag => cleanTags.includes(peerTag.toLowerCase().trim()));
    });

    if (index !== -1) {
      matchedPeer = queue.splice(index, 1)[0];
    }
  }

  // If no interest match, pick the first user in the queue
  if (!matchedPeer && queue.length > 0) {
    matchedPeer = queue.shift();
  }

  if (matchedPeer) {
    // Found a match!
    const peerId = matchedPeer.socketId;
    const peerSocket = matchedPeer.socket;
    const roomId = `room_${socketId}_${peerId}`;

    // Setup active match mapping
    activeMatches.set(socketId, { peerId, roomId, mode });
    activeMatches.set(peerId, { peerId: socketId, roomId, mode });

    // Join room
    socket.join(roomId);
    peerSocket.join(roomId);

    // Notify both clients
    // Designate initiator: socket is initiator, peer is receiver
    socket.emit('match-found', {
      peerId,
      roomId,
      isInitiator: true,
      sharedTags: tags.filter(t => matchedPeer.tags.includes(t)),
      peerDetails: matchedPeer.details
    });

    peerSocket.emit('match-found', {
      peerId: socketId,
      roomId,
      isInitiator: false,
      sharedTags: tags.filter(t => matchedPeer.tags.includes(t)),
      peerDetails: userDetails
    });

    console.log(`Matched Room: ${roomId} | Mode: ${mode}`);
    broadcastStats();
  } else {
    // Put current user in queue
    queue.push({
      socketId,
      socket,
      tags,
      mode,
      details: userDetails
    });
    console.log(`Socket ${socketId} added to ${mode} queue. Queue size: ${queue.length}`);
    socket.emit('waiting');
    broadcastStats();
  }
}

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  
  // Send initial stats
  socket.emit('stats-update', {
    totalOnline: io.engine.clientsCount,
    inQueue: queues.text.length + queues.video.length,
    inChat: Math.floor(activeMatches.size / 2)
  });

  // Client requests a match
  socket.on('find-match', ({ mode, tags, gender, ageGroup, country, countryFlag }) => {
    if (mode !== 'text' && mode !== 'video') return;
    findMatch(socket, mode, tags || [], { gender, ageGroup, country, countryFlag });
  });

  // WebRTC signaling relay
  socket.on('signal', (data) => {
    const match = activeMatches.get(socket.id);
    if (match) {
      // Send directly to paired peer
      io.to(match.peerId).emit('signal', data);
    }
  });

  // Client skips/next partner
  socket.on('skip', () => {
    console.log(`Socket ${socket.id} requested skip`);
    handleDisconnect(socket);
  });

  // Client disconnects
  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    handleDisconnect(socket);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Matchmaking server listening on port ${PORT}`);
});
