export function registerSocketHandlers(io, roomManager, engine) {
  io.on('connection', (socket) => {
    const safeReply = (cb, payload) => {
      if (typeof cb === 'function') cb(payload);
    };

    const syncPlayerAfterJoin = (room, player) => {
      socket.join(room.code);
      engine.hooks.broadcastRoomState(room);
      engine.hooks.emitPrivateState(room, player.id);
    };

    // 1. Create Room
    socket.on('room:create', (payload = {}, cb) => {
      try {
        const res = roomManager.createRoom({
          socketId: socket.id,
          playerName: payload.playerName,
          avatarId: payload.avatarId,
          department: payload.department,
        });
        if (!res.ok) return safeReply(cb, res);

        syncPlayerAfterJoin(res.room, res.player);
        return safeReply(cb, {
          ok: true,
          roomCode: res.room.code,
          playerId: res.player.id,
          playerName: res.player.name,
        });
      } catch (err) {
        console.error('[room:create]', err);
        return safeReply(cb, { ok: false, error: 'Gagal membuat ruangan.' });
      }
    });

    // 2. Join Room
    socket.on('room:join', (payload = {}, cb) => {
      try {
        const res = roomManager.joinRoom({
          socketId: socket.id,
          roomCode: payload.roomCode,
          playerName: payload.playerName,
          avatarId: payload.avatarId,
          department: payload.department,
        });
        if (!res.ok) return safeReply(cb, res);

        syncPlayerAfterJoin(res.room, res.player);
        return safeReply(cb, {
          ok: true,
          roomCode: res.room.code,
          playerId: res.player.id,
          playerName: res.player.name,
        });
      } catch (err) {
        console.error('[room:join]', err);
        return safeReply(cb, { ok: false, error: 'Gagal bergabung ke ruangan.' });
      }
    });

    // 3. Auto-Reconnect from localStorage
    socket.on('room:reconnect', (payload = {}, cb) => {
      try {
        const res = roomManager.reconnectPlayer({
          socketId: socket.id,
          roomCode: payload.roomCode,
          playerId: payload.playerId,
        });
        if (!res.ok) return safeReply(cb, res);

        syncPlayerAfterJoin(res.room, res.player);
        return safeReply(cb, {
          ok: true,
          roomCode: res.room.code,
          playerId: res.player.id,
          playerName: res.player.name,
        });
      } catch (err) {
        console.error('[room:reconnect]', err);
        return safeReply(cb, { ok: false, error: 'Gagal menyambung ulang ke ruangan.' });
      }
    });

    // 4. Leave Room
    socket.on('room:leave', (_payload, cb) => {
      try {
        const res = roomManager.leaveRoom(socket.id);
        if (res?.room) {
          socket.leave(res.room.code);
          if (roomManager.rooms.has(res.room.code)) {
            engine.hooks.broadcastRoomState(res.room);
          }
        }
        return safeReply(cb, { ok: true });
      } catch (err) {
        console.error('[room:leave]', err);
        return safeReply(cb, { ok: false, error: 'Gagal keluar ruangan.' });
      }
    });

    // 5. Add Bot (Solo Testing)
    socket.on('room:add_bot', (_payload, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = roomManager.addBot(session.room.code, session.player.id);
      if (!res.ok) return safeReply(cb, res);

      engine.hooks.broadcastRoomState(res.room);
      return safeReply(cb, { ok: true, botName: res.bot.name });
    });

    // 6. Remove Player / Bot (Host in Lobby)
    socket.on('room:kick', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = roomManager.removePlayerByHost(
        session.room.code,
        session.player.id,
        payload.targetPlayerId
      );
      if (!res.ok) return safeReply(cb, res);

      if (res.removedPlayer?.socketId) {
        io.to(res.removedPlayer.socketId).emit('room:kicked', {
          reason: 'Kamu dikeluarkan dari ruangan oleh Host.',
        });
        const kickedSocket = io.sockets.sockets.get(res.removedPlayer.socketId);
        if (kickedSocket) kickedSocket.leave(res.room.code);
      }

      engine.hooks.broadcastRoomState(res.room);
      return safeReply(cb, { ok: true });
    });

    // 7. Start Game
    socket.on('game:start', (_payload, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.startGame(session.room, session.player.id);
      return safeReply(cb, res);
    });

    // 8. Night Action (Penjilat, Anak IT, Mentor Baik, Anak Magang)
    socket.on('night:action', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.submitNightAction(session.room, session.player.id, payload);
      return safeReply(cb, res);
    });

    // 9. Ready for Morning (Passive night roles / Anak IT during Server Down)
    socket.on('night:ready', (_payload, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.markReadyForMorning(session.room, session.player.id);
      return safeReply(cb, res);
    });

    // 10. Private Sticky Note ("Curiga")
    socket.on('note:save', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.saveStickyNote(session.room, session.player.id, payload);
      return safeReply(cb, res);
    });

    // 11. Grup Alumni Clue Icon Vote (supports both clueId & legacy emoji field)
    socket.on('alumni:vote_clue', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.submitAlumniClue(
        session.room,
        session.player.id,
        payload.clueId || payload.emoji
      );
      return safeReply(cb, res);
    });

    socket.on('alumni:vote_emoji', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.submitAlumniClue(
        session.room,
        session.player.id,
        payload.clueId || payload.emoji
      );
      return safeReply(cb, res);
    });

    // 12. Day "CC ke Bos" Accusation
    socket.on('day:cc_bos', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.triggerCcKeBos(session.room, session.player.id, payload.targetId);
      return safeReply(cb, res);
    });

    // 13. Day SP3 Vote
    socket.on('day:vote', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.submitDayVote(session.room, session.player.id, payload.targetId);
      return safeReply(cb, res);
    });

    // 14. Chat Messages (public | penjilat | alumni)
    socket.on('chat:send', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.sendChatMessage(
        session.room,
        session.player.id,
        payload.channel || 'public',
        payload.text
      );
      return safeReply(cb, res);
    });

    // 14b. Surat Kaleng (1x Anonymous Message per player per game)
    socket.on('chat:surat_kaleng', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.sendSuratKaleng(session.room, session.player.id, payload.text);
      return safeReply(cb, res);
    });

    // 14c. Live Meeting Floating Reaction (Zoom / Google Meet style)
    socket.on('day:reaction', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.triggerReaction(session.room, session.player.id, payload.reactionId);
      return safeReply(cb, res);
    });

    // 14d. Last Words / Surat Resign (10s before DI-SP3'd player enters Grup Alumni)
    socket.on('last_words:submit', (payload = {}, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.submitLastWords(session.room, session.player.id, payload.text);
      return safeReply(cb, res);
    });

    // 15. Play Again (Reset to Lobby) & Instant Rematch
    socket.on('game:reset', (_payload, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.resetToLobby(session.room, session.player.id);
      return safeReply(cb, res);
    });

    socket.on('game:rematch', (_payload, cb) => {
      const session = roomManager.getSessionBySocket(socket.id);
      if (!session) return safeReply(cb, { ok: false, error: 'Sesi tidak ditemukan.' });

      const res = engine.rematchGame(session.room, session.player.id);
      return safeReply(cb, res);
    });

    // Disconnect handling (preserves player slot for auto-reconnect)
    socket.on('disconnect', () => {
      const res = roomManager.handleDisconnect(socket.id);
      if (res?.room && roomManager.rooms.has(res.room.code)) {
        engine.hooks.broadcastRoomState(res.room);
      }
    });
  });
}
