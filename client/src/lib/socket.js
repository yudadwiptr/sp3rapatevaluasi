import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL?.trim() || undefined;

export const socket = io(SERVER_URL, {
  autoConnect: true,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 4000,
});
