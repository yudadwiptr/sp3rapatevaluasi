import crypto from 'crypto';
import {
  BOT_PROFILES,
  DEPARTMENTS,
  MAX_PLAYERS,
  PHASES,
  PLAYER_STATUS,
  ROLES,
  getRoleDistribution,
} from '../constants/gameConfig.js';
import { clearBotTimers } from './botController.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Avoids confusing I/O

export class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.socketToSession = new Map(); // socketId -> { roomCode, playerId }
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      let code = '';
      for (let i = 0; i < 4; i += 1) {
        code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(2).toString('hex').toUpperCase();
  }

  normalizeRoomCode(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
  }

  generatePlayerId() {
    return `emp_${crypto.randomBytes(6).toString('hex')}`;
  }

  generateEmployeeCode(room) {
    const seq = String(room.employeeSeq || 1).padStart(3, '0');
    room.employeeSeq = (room.employeeSeq || 1) + 1;
    return `EMP-${seq}`;
  }

  createRoom({ socketId, playerName, avatarId, department }) {
    const cleanName = String(playerName || '').trim().slice(0, 20);
    if (!cleanName) {
      return { ok: false, error: 'Nama karyawan wajib diisi.' };
    }

    const code = this.generateRoomCode();
    const playerId = this.generatePlayerId();

    const room = {
      code,
      hostId: playerId,
      phase: PHASES.LOBBY,
      day: 0,
      phaseEndsAt: null,
      phaseDuration: 0,
      phaseTimer: null,
      verdictTimer: null,
      botTimers: [],
      employeeSeq: 1,
      players: new Map(),
      activeEvent: null,
      morningReport: null,
      dayVerdict: null,
      lastWordsState: null,
      bulletinClue: null, // Latest winning Alumni clue icon
      ccHistory: [], // Recent "CC ke Bos" alerts
      dayVotes: {}, // voterId -> targetId | 'SKIP'
      nightState: this.createEmptyNightState(),
      chats: {
        public: [],
        penjilat: [],
        alumni: [],
      },
      telemetry: null,
      gameOver: null,
      createdAt: Date.now(),
    };

    const host = this.createPlayerRecord(room, {
      id: playerId,
      socketId,
      name: cleanName,
      avatarId: Number(avatarId) || 1,
      department: department || DEPARTMENTS[0],
      isHost: true,
      isBot: false,
    });

    room.players.set(playerId, host);
    this.rooms.set(code, room);
    this.socketToSession.set(socketId, { roomCode: code, playerId });

    return { ok: true, room, player: host };
  }

  createEmptyNightState() {
    return {
      penjilatVotes: {}, // penjilatId -> targetId
      mentorTargetId: null,
      submittedIds: new Set(),
      readyForMorningIds: new Set(),
      alumniEmojiVotes: {}, // alumniId -> emoji
      quickAdvanced: false,
    };
  }

  createPlayerRecord(room, { id, socketId, name, avatarId, department, isHost, isBot }) {
    return {
      id,
      socketId,
      name,
      avatarId,
      department,
      employeeCode: this.generateEmployeeCode(room),
      isHost,
      isBot,
      connected: true,
      status: PLAYER_STATUS.ALIVE,
      role: null,
      team: null,
      eliminatedDay: null,
      eliminatedReason: null,
      lastBackupTargetId: null,
      lastCcAt: 0,
      lastReactionAt: 0,
      usedSuratKaleng: false,
      nepoShieldUsed: false,
      revealedPublicRole: null,
      winStreak: 0,
      totalWins: 0,
      investigationLogs: [],
      stickyNotes: {}, // Private: { [targetId]: { tag, text, updatedAt } }
      nightActionSelection: null,
    };
  }

  joinRoom({ socketId, roomCode, playerName, avatarId, department }) {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Ruangan "${code || roomCode}" tidak ditemukan.` };
    }
    if (room.phase !== PHASES.LOBBY) {
      return { ok: false, error: 'Rapat sudah dimulai! Tidak bisa masuk di tengah permainan.' };
    }
    if (room.players.size >= MAX_PLAYERS) {
      return { ok: false, error: `Ruangan sudah penuh (maksimal ${MAX_PLAYERS} karyawan).` };
    }

    const cleanName = String(playerName || '').trim().slice(0, 20);
    if (!cleanName) {
      return { ok: false, error: 'Nama karyawan wajib diisi.' };
    }

    const duplicate = Array.from(room.players.values()).find(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'Nama tersebut sudah dipakai karyawan lain di ruangan ini.' };
    }

    const playerId = this.generatePlayerId();
    const player = this.createPlayerRecord(room, {
      id: playerId,
      socketId,
      name: cleanName,
      avatarId: Number(avatarId) || ((room.players.size % 10) + 1),
      department: department || DEPARTMENTS[room.players.size % DEPARTMENTS.length],
      isHost: false,
      isBot: false,
    });

    room.players.set(playerId, player);
    this.socketToSession.set(socketId, { roomCode: code, playerId });

    return { ok: true, room, player };
  }

  reconnectPlayer({ socketId, roomCode, playerId }) {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Sesi ruangan sudah berakhir.' };
    }

    const player = room.players.get(playerId);
    if (!player || player.isBot) {
      return { ok: false, error: 'Data karyawan tidak ditemukan di ruangan ini.' };
    }

    // Clear old socket binding if present
    if (player.socketId && player.socketId !== socketId) {
      this.socketToSession.delete(player.socketId);
    }

    player.socketId = socketId;
    player.connected = true;
    this.socketToSession.set(socketId, { roomCode: code, playerId });

    return { ok: true, room, player };
  }

  addBot(roomCode, requesterId) {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Ruangan tidak ditemukan.' };
    if (room.hostId !== requesterId) {
      return { ok: false, error: 'Hanya Host yang dapat menambah bot.' };
    }
    if (room.phase !== PHASES.LOBBY) {
      return { ok: false, error: 'Bot hanya bisa ditambahkan saat di Lobby.' };
    }
    if (room.players.size >= MAX_PLAYERS) {
      return { ok: false, error: `Maksimal ${MAX_PLAYERS} karyawan per ruangan.` };
    }

    const usedNames = new Set(Array.from(room.players.values()).map((p) => p.name.toLowerCase()));
    let profile = BOT_PROFILES.find((b) => !usedNames.has(b.name.toLowerCase()));
    if (!profile) {
      let num = 1;
      while (usedNames.has(`bot magang ${num}`)) num += 1;
      profile = {
        name: `Bot Magang ${num}`,
        department: DEPARTMENTS[num % DEPARTMENTS.length],
        avatarId: (num % 10) + 1,
      };
    }

    const botId = `bot_${crypto.randomBytes(5).toString('hex')}`;
    const bot = this.createPlayerRecord(room, {
      id: botId,
      socketId: null,
      name: profile.name,
      avatarId: profile.avatarId,
      department: profile.department,
      isHost: false,
      isBot: true,
    });

    room.players.set(botId, bot);
    return { ok: true, room, bot };
  }

  removePlayerByHost(roomCode, requesterId, targetPlayerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Ruangan tidak ditemukan.' };
    if (room.hostId !== requesterId) {
      return { ok: false, error: 'Hanya Host yang dapat mengeluarkan peserta.' };
    }
    if (room.phase !== PHASES.LOBBY) {
      return { ok: false, error: 'Peserta hanya bisa dikeluarkan saat di Lobby.' };
    }
    if (targetPlayerId === requesterId) {
      return { ok: false, error: 'Host tidak dapat mengeluarkan diri sendiri.' };
    }

    const target = room.players.get(targetPlayerId);
    if (!target) return { ok: false, error: 'Peserta tidak ditemukan.' };

    room.players.delete(targetPlayerId);
    if (target.socketId) {
      this.socketToSession.delete(target.socketId);
    }

    return { ok: true, room, removedPlayer: target };
  }

  leaveRoom(socketId) {
    const session = this.socketToSession.get(socketId);
    if (!session) return null;

    const { roomCode, playerId } = session;
    this.socketToSession.delete(socketId);

    const room = this.rooms.get(roomCode);
    if (!room) return null;

    const player = room.players.get(playerId);
    if (!player) return null;

    if (room.phase === PHASES.LOBBY) {
      room.players.delete(playerId);
      this.reassignHostIfNeeded(room);
      this.cleanupRoomIfNoHumans(room);
      return { room, player, removed: true };
    }

    // Mid-game voluntary leave: mark disconnected; transfer host if needed
    player.connected = false;
    player.socketId = null;
    this.reassignHostIfNeeded(room);
    this.cleanupRoomIfNoHumans(room);
    return { room, player, removed: false };
  }

  handleDisconnect(socketId) {
    const session = this.socketToSession.get(socketId);
    if (!session) return null;

    const { roomCode, playerId } = session;
    this.socketToSession.delete(socketId);

    const room = this.rooms.get(roomCode);
    if (!room) return null;

    const player = room.players.get(playerId);
    if (!player) return null;

    player.connected = false;
    // Keep player in room (even in lobby briefly) so page refresh auto-reconnects cleanly!
    return { room, player };
  }

  reassignHostIfNeeded(room) {
    const currentHost = room.players.get(room.hostId);
    if (currentHost && !currentHost.isBot && currentHost.connected) return;

    const nextHuman = Array.from(room.players.values()).find((p) => !p.isBot && p.connected)
      || Array.from(room.players.values()).find((p) => !p.isBot);

    if (nextHuman) {
      for (const p of room.players.values()) {
        p.isHost = p.id === nextHuman.id;
      }
      room.hostId = nextHuman.id;
    }
  }

  cleanupRoomIfNoHumans(room) {
    const hasHuman = Array.from(room.players.values()).some((p) => !p.isBot);
    if (!hasHuman) {
      if (room.phaseTimer) clearTimeout(room.phaseTimer);
      if (room.verdictTimer) clearTimeout(room.verdictTimer);
      clearBotTimers(room);
      this.rooms.delete(room.code);
    }
  }

  getSessionBySocket(socketId) {
    const session = this.socketToSession.get(socketId);
    if (!session) return null;
    const room = this.rooms.get(session.roomCode);
    if (!room) return null;
    const player = room.players.get(session.playerId);
    if (!player) return null;
    return { room, player };
  }

  /**
   * STRICT ANTI-CHEAT PUBLIC ROOM SERIALIZER
   * Never includes role, team, sticky notes, or secret actions while phase !== GAME_OVER.
   */
  serializePublicRoom(room) {
    const isGameOver = room.phase === PHASES.GAME_OVER;
    const playerList = Array.from(room.players.values()).map((p) => {
      const base = {
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        department: p.department,
        employeeCode: p.employeeCode,
        isHost: p.isHost,
        isBot: p.isBot,
        connected: p.connected,
        status: p.status,
        eliminatedDay: p.eliminatedDay,
        eliminatedReason: p.eliminatedReason,
        revealedPublicRole: p.revealedPublicRole || null,
        winStreak: p.winStreak || 0,
        totalWins: p.totalWins || 0,
        hasVotedDay: Boolean(room.dayVotes[p.id]),
        dayVoteTargetId:
          room.phase === PHASES.RAPAT_EVALUASI ? room.dayVotes[p.id] || null : null,
        hasSubmittedNight:
          room.phase === PHASES.JAM_LEMBUR
            ? room.nightState.submittedIds.has(p.id) ||
              room.nightState.readyForMorningIds.has(p.id)
            : false,
      };

      if (isGameOver) {
        base.role = p.role;
        base.team = p.team;
      }
      return base;
    });

    // Public vote tally during RAPAT_EVALUASI
    const voteCounts = {};
    if (room.phase === PHASES.RAPAT_EVALUASI) {
      for (const targetId of Object.values(room.dayVotes)) {
        voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
      }
    }

    // Active event info safe for public view
    // Note: SERVER_DOWN is revealed as office IT incident; GOSIP_PANTRY only revealed once morning starts
    let publicEvent = null;
    if (room.activeEvent) {
      if (room.phase === PHASES.JAM_LEMBUR) {
        if (room.activeEvent.type === 'SERVER_DOWN') {
          publicEvent = {
            type: room.activeEvent.type,
            title: room.activeEvent.title,
            description: room.activeEvent.description,
          };
        }
      } else {
        publicEvent = room.activeEvent;
      }
    }

    const previewRoles = getRoleDistribution(
      Math.min(Math.max(playerList.length, 5), MAX_PLAYERS)
    );

    return {
      code: room.code,
      hostId: room.hostId,
      phase: room.phase,
      day: room.day,
      phaseEndsAt: room.phaseEndsAt,
      phaseDuration: room.phaseDuration,
      serverNow: Date.now(),
      players: playerList,
      roleCompositionPreview: previewRoles,
      activeEvent: publicEvent,
      morningReport: room.morningReport,
      dayVerdict: room.dayVerdict,
      lastWordsState: room.lastWordsState,
      bulletinClue: room.bulletinClue,
      ccHistory: room.ccHistory.slice(-15),
      voteCounts,
      publicMessages: room.chats.public.slice(-80),
      gameOver: isGameOver ? room.gameOver : null,
    };
  }

  /**
   * STRICT PRIVATE PLAYER SERIALIZER
   * Emitted ONLY to io.to(player.socketId).emit('player:private', ...)
   */
  serializePrivatePlayer(room, player) {
    const isPenjilat = player.role === ROLES.PENJILAT;
    const isBuzzer = player.role === ROLES.BUZZER_KANTOR;
    const isEliminated = player.status !== PLAYER_STATUS.ALIVE;

    // Only Penjilat and Buzzer Kantor know who the Penjilat are
    let penjilatTeammates = [];
    if (isPenjilat || isBuzzer) {
      penjilatTeammates = Array.from(room.players.values())
        .filter((p) => p.role === ROLES.PENJILAT)
        .map((p) => ({ id: p.id, name: p.name, status: p.status }));
    }

    // Only ALIVE Penjilat see live Penjilat sabotage votes during JAM_LEMBUR
    const penjilatVotes =
      isPenjilat && player.status === PLAYER_STATUS.ALIVE && room.phase === PHASES.JAM_LEMBUR
        ? { ...room.nightState.penjilatVotes }
        : null;

    // Only eliminated players see Grup Alumni chat & emoji vote counts
    const alumniEmojiVotes =
      isEliminated && room.phase === PHASES.JAM_LEMBUR
        ? { ...room.nightState.alumniEmojiVotes }
        : null;

    return {
      playerId: player.id,
      role: player.role,
      team: player.team,
      status: player.status,
      penjilatTeammates,
      penjilatVotes,
      investigationLogs: player.investigationLogs || [],
      stickyNotes: player.stickyNotes || {},
      lastBackupTargetId: player.role === ROLES.MENTOR_BAIK ? player.lastBackupTargetId : null,
      nightActionSubmitted: room.nightState.submittedIds.has(player.id),
      nightActionSelection: player.nightActionSelection,
      readyForMorning: room.nightState.readyForMorningIds.has(player.id),
      canUseSuratKaleng: !player.usedSuratKaleng && player.status === PLAYER_STATUS.ALIVE,
      usedSuratKaleng: Boolean(player.usedSuratKaleng),
      nepoShieldUsed: Boolean(player.nepoShieldUsed),
      alumniEmojiVotes,
      myAlumniEmoji: isEliminated ? room.nightState.alumniEmojiVotes[player.id] || null : null,
      penjilatMessages: isPenjilat ? room.chats.penjilat.slice(-60) : [],
      alumniMessages: isEliminated ? room.chats.alumni.slice(-60) : [],
    };
  }
}
