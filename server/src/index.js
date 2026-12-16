import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { RoomManager } from './engine/roomManager.js';
import { GameEngine } from './engine/gameEngine.js';
import { registerSocketHandlers } from './sockets/registerHandlers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const RAW_ORIGINS = process.env.CLIENT_ORIGIN || '*';

function buildCorsOrigin() {
  if (RAW_ORIGINS.trim() === '*') return true;
  const list = RAW_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return (origin, callback) => {
    if (!origin || list.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  };
}

const corsOptions = {
  origin: buildCorsOrigin(),
  methods: ['GET', 'POST'],
  credentials: true,
};

const app = express();
app.use(cors(corsOptions));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: corsOptions,
  pingTimeout: 25000,
  pingInterval: 10000,
});

const roomManager = new RoomManager();

const engine = new GameEngine(roomManager, {
  broadcastRoomState(room) {
    io.to(room.code).emit('room:state', roomManager.serializePublicRoom(room));
  },
  emitPrivateState(room, playerId) {
    const player = room.players.get(playerId);
    if (!player || player.isBot || !player.socketId) return;
    io.to(player.socketId).emit(
      'player:private',
      roomManager.serializePrivatePlayer(room, player)
    );
  },
  emitAllPrivateStates(room) {
    for (const player of room.players.values()) {
      if (player.isBot || !player.socketId) continue;
      io.to(player.socketId).emit(
        'player:private',
        roomManager.serializePrivatePlayer(room, player)
      );
    }
  },
  emitToRoom(room, eventName, payload) {
    io.to(room.code).emit(eventName, payload);
  },
  emitToPlayers(players, eventName, payload) {
    for (const p of players) {
      if (p.socketId) {
        io.to(p.socketId).emit(eventName, payload);
      }
    }
  },
});

registerSocketHandlers(io, roomManager, engine);

// Health & diagnostics endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sp3-rapat-evaluasi-server',
    activeRooms: roomManager.rooms.size,
    timestamp: new Date().toISOString(),
  });
});

// Optional single-service production static client serving when client/dist exists
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`[Bukan Penjilat] Office Sabotase Party Game server running on http://localhost:${PORT}`);
});
