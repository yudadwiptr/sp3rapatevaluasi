import crypto from 'crypto';
import {
  ALUMNI_CLUES,
  MAX_PLAYERS,
  MEETING_REACTIONS,
  MIN_PLAYERS,
  PHASES,
  PLAYER_STATUS,
  RANDOM_EVENTS,
  RANDOM_EVENT_CHANCE,
  ROLE_META,
  ROLES,
  TEAMS,
  TIMERS,
  getRoleDistribution,
  shuffleArray,
} from '../constants/gameConfig.js';
import {
  calculateEndGameAwards,
  createInitialTelemetry,
  recordDayVoteTelemetry,
} from './awardsCalculator.js';
import {
  clearBotTimers,
  scheduleDayBotActions,
  scheduleLastWordsBotAction,
  scheduleNightBotActions,
} from './botController.js';

export class GameEngine {
  constructor(roomManager, hooks = {}) {
    this.roomManager = roomManager;
    this.hooks = {
      broadcastRoomState: hooks.broadcastRoomState || (() => {}),
      emitPrivateState: hooks.emitPrivateState || (() => {}),
      emitAllPrivateStates: hooks.emitAllPrivateStates || (() => {}),
      emitToRoom: hooks.emitToRoom || (() => {}),
      emitToPlayers: hooks.emitToPlayers || (() => {}),
    };
  }

  clearPhaseTimers(room) {
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = null;
    }
    if (room.verdictTimer) {
      clearTimeout(room.verdictTimer);
      room.verdictTimer = null;
    }
    clearBotTimers(room);
  }

  setPhaseTimer(room, durationSec, onExpire) {
    if (room.phaseTimer) clearTimeout(room.phaseTimer);
    room.phaseDuration = durationSec;
    room.phaseEndsAt = Date.now() + durationSec * 1000;
    room.phaseTimer = setTimeout(() => {
      room.phaseTimer = null;
      onExpire();
    }, durationSec * 1000);
  }

  shortCircuitTimer(room, secondsLeft, onExpire) {
    if (!room.phaseEndsAt) return;
    const remainingMs = room.phaseEndsAt - Date.now();
    if (remainingMs <= secondsLeft * 1000) return;

    if (room.phaseTimer) clearTimeout(room.phaseTimer);
    room.phaseEndsAt = Date.now() + secondsLeft * 1000;
    room.phaseTimer = setTimeout(() => {
      room.phaseTimer = null;
      onExpire();
    }, secondsLeft * 1000);
    this.hooks.broadcastRoomState(room);
  }

  addSystemMessage(room, channel, text, tag = 'SYSTEM') {
    const msg = {
      id: `sys_${crypto.randomBytes(4).toString('hex')}`,
      channel,
      senderId: 'SYSTEM',
      senderName: 'Sistem HRD',
      tag,
      text,
      isSystem: true,
      timestamp: Date.now(),
    };
    room.chats[channel].push(msg);
    if (room.chats[channel].length > 120) {
      room.chats[channel].shift();
    }
    this.broadcastChatMessage(room, channel, msg);
  }

  broadcastChatMessage(room, channel, msg) {
    if (channel === 'public') {
      this.hooks.emitToRoom(room, 'chat:message', msg);
    } else if (channel === 'penjilat') {
      const recipients = Array.from(room.players.values()).filter(
        (p) => p.role === ROLES.PENJILAT && !p.isBot && p.socketId
      );
      this.hooks.emitToPlayers(recipients, 'chat:message', msg);
    } else if (channel === 'alumni') {
      const recipients = Array.from(room.players.values()).filter(
        (p) => p.status !== PLAYER_STATUS.ALIVE && !p.isBot && p.socketId
      );
      this.hooks.emitToPlayers(recipients, 'chat:message', msg);
    }
  }

  startGame(room, requesterId) {
    if (room.hostId !== requesterId) {
      return { ok: false, error: 'Hanya Host yang dapat memulai Rapat Evaluasi.' };
    }
    if (room.phase !== PHASES.LOBBY) {
      return { ok: false, error: 'Permainan sudah berlangsung.' };
    }
    const count = room.players.size;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) {
      return {
        ok: false,
        error: `Butuh ${MIN_PLAYERS}–${MAX_PLAYERS} karyawan untuk mulai (saat ini ${count}).`,
      };
    }

    const roles = shuffleArray(getRoleDistribution(count));
    const players = Array.from(room.players.values());

    players.forEach((p, idx) => {
      const roleId = roles[idx];
      const meta = ROLE_META[roleId];
      p.role = roleId;
      p.team = meta.team;
      p.status = PLAYER_STATUS.ALIVE;
      p.eliminatedDay = null;
      p.eliminatedReason = null;
      p.lastBackupTargetId = null;
      p.lastCcAt = 0;
      p.lastReactionAt = 0;
      p.usedSuratKaleng = false;
      p.nepoShieldUsed = false;
      p.revealedPublicRole = null;
      p.investigationLogs = [];
      p.stickyNotes = {};
      p.nightActionSelection = null;
    });

    room.day = 0;
    room.activeEvent = null;
    room.morningReport = null;
    room.dayVerdict = null;
    room.lastWordsState = null;
    room.bulletinClue = null;
    room.ccHistory = [];
    room.dayVotes = {};
    room.nightState = this.roomManager.createEmptyNightState();
    room.chats = { public: [], penjilat: [], alumni: [] };
    room.telemetry = createInitialTelemetry(players);
    room.gameOver = null;

    this.transitionToRoleReveal(room);
    return { ok: true };
  }

  rematchGame(room, requesterId) {
    if (room.hostId !== requesterId) {
      return { ok: false, error: 'Hanya Host yang dapat memulai Rematch.' };
    }
    const resetRes = this.resetToLobby(room, requesterId);
    if (!resetRes.ok) return resetRes;
    if (room.players.size < MIN_PLAYERS) {
      return {
        ok: false,
        error: `Jumlah pemain aktif kurang dari ${MIN_PLAYERS}. Dikembalikan ke Lobby.`,
      };
    }
    return this.startGame(room, requesterId);
  }

  transitionToRoleReveal(room) {
    this.clearPhaseTimers(room);
    room.phase = PHASES.ROLE_REVEAL;

    this.addSystemMessage(
      room,
      'public',
      'Surat Tugas dibagikan! Cek ID Card role rahasiamu secara privat.',
      'INFO'
    );

    this.setPhaseTimer(room, TIMERS.ROLE_REVEAL, () => {
      this.transitionToNight(room);
    });

    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);
  }

  rollDailyRandomEvent(room) {
    const chance =
      typeof room.forcedEventChance === 'number'
        ? room.forcedEventChance
        : RANDOM_EVENT_CHANCE;
    if (Math.random() >= chance) {
      return null;
    }

    const aliveAnakIt = Array.from(room.players.values()).some(
      (p) => p.status === PLAYER_STATUS.ALIVE && p.role === ROLES.ANAK_IT
    );

    const pool = [RANDOM_EVENTS.SIDAK_DIREKSI, RANDOM_EVENTS.GOSIP_PANTRY];
    if (aliveAnakIt) {
      pool.push(RANDOM_EVENTS.SERVER_DOWN);
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];

    if (picked === RANDOM_EVENTS.SERVER_DOWN) {
      return {
        type: RANDOM_EVENTS.SERVER_DOWN,
        title: 'Gangguan Server Down',
        description:
          'Server log kantor sedang crash malam ini. Anak IT tidak bisa memeriksa log karyawan.',
      };
    }
    if (picked === RANDOM_EVENTS.SIDAK_DIREKSI) {
      return {
        type: RANDOM_EVENTS.SIDAK_DIREKSI,
        title: 'Sidak Direksi Mendadak',
        description:
          'Direksi datang mendadak! Durasi Rapat Evaluasi hari ini dipangkas menjadi 30 detik.',
      };
    }
    return {
      type: RANDOM_EVENTS.GOSIP_PANTRY,
      title: 'Gosip Pantry Bocor',
      description: 'Kabar rahasia dari pantry akan muncul saat Email Blast pagi.',
      fact: null,
    };
  }

  generateGosipPantryFact(room) {
    const alive = Array.from(room.players.values()).filter(
      (p) => p.status === PLAYER_STATUS.ALIVE
    );
    const alivePenjilat = alive.filter((p) => p.role === ROLES.PENJILAT);
    const aliveJujur = alive.filter((p) => p.team === TEAMS.JUJUR);

    if (alivePenjilat.length > 0 && alive.length >= 3) {
      const culprit = alivePenjilat[Math.floor(Math.random() * alivePenjilat.length)];
      const others = shuffleArray(alive.filter((p) => p.id !== culprit.id)).slice(0, 2);
      const trio = shuffleArray([culprit, ...others]);
      return `Minimal ada 1 Penjilat di antara ${trio[0].name}, ${trio[1].name}, dan ${trio[2].name}!`;
    }

    if (aliveJujur.length > 0 && alive.length >= 2) {
      const innocent = aliveJujur[Math.floor(Math.random() * aliveJujur.length)];
      const other = shuffleArray(alive.filter((p) => p.id !== innocent.id))[0];
      const pair = shuffleArray([innocent, other]);
      return `Minimal ada 1 Karyawan Jujur di antara ${pair[0].name} dan ${pair[1].name}.`;
    }

    return 'Pantry kantor hening, tapi aroma kopi gosong tercium mencurigakan.';
  }

  transitionToNight(room) {
    this.clearPhaseTimers(room);
    room.day += 1;
    room.phase = PHASES.JAM_LEMBUR;
    room.dayVerdict = null;
    room.lastWordsState = null;
    room.dayVotes = {};
    room.nightState = this.roomManager.createEmptyNightState();

    for (const p of room.players.values()) {
      p.nightActionSelection = null;
    }

    room.activeEvent = this.rollDailyRandomEvent(room);

    this.addSystemMessage(
      room,
      'public',
      `Jam Lembur Hari ke-${room.day} dimulai. Lampu kantor dipadamkan...`,
      'NIGHT'
    );

    if (room.activeEvent?.type === RANDOM_EVENTS.SERVER_DOWN) {
      this.addSystemMessage(
        room,
        'public',
        '[IT ALERT] Server kantor mengalami DOWN total malam ini!',
        'ALERT'
      );
    }

    this.setPhaseTimer(room, TIMERS.JAM_LEMBUR, () => {
      this.resolveNightAndStartMorning(room);
    });

    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);

    scheduleNightBotActions(room, this);
  }

  submitNightAction(room, playerId, payload = {}) {
    if (room.phase !== PHASES.JAM_LEMBUR) {
      return { ok: false, error: 'Aksi lembur hanya bisa dilakukan saat Jam Lembur.' };
    }

    const player = room.players.get(playerId);
    if (!player || player.status !== PLAYER_STATUS.ALIVE) {
      return { ok: false, error: 'Hanya karyawan aktif yang bisa melakukan aksi lembur.' };
    }

    if (player.role === ROLES.PENJILAT) {
      const target = room.players.get(payload.targetId);
      if (!target || target.status !== PLAYER_STATUS.ALIVE) {
        return { ok: false, error: 'Target sabotase tidak valid.' };
      }
      if (target.role === ROLES.PENJILAT) {
        return { ok: false, error: 'Tidak bisa menyabotase sesama Penjilat.' };
      }

      room.nightState.penjilatVotes[player.id] = target.id;
      room.nightState.submittedIds.add(player.id);
      player.nightActionSelection = { targetId: target.id };

      for (const p of room.players.values()) {
        if (p.role === ROLES.PENJILAT && p.status === PLAYER_STATUS.ALIVE) {
          this.hooks.emitPrivateState(room, p.id);
        }
      }
      this.hooks.broadcastRoomState(room);
      this.checkNightQuickAdvance(room);
      return { ok: true };
    }

    if (player.role === ROLES.ANAK_IT) {
      if (room.activeEvent?.type === RANDOM_EVENTS.SERVER_DOWN) {
        return { ok: false, error: 'Server Down! Log server tidak dapat diakses malam ini.' };
      }
      if (room.nightState.submittedIds.has(player.id)) {
        return { ok: false, error: 'Kamu sudah memeriksa log server malam ini.' };
      }
      const target = room.players.get(payload.targetId);
      if (!target || target.status !== PLAYER_STATUS.ALIVE || target.id === player.id) {
        return { ok: false, error: 'Pilih 1 karyawan aktif lain untuk dicek log-nya.' };
      }

      const detectedTeam = ROLE_META[target.role].seerResult;
      const label =
        detectedTeam === TEAMS.SABOTASE
          ? 'KUBU SABOTASE'
          : detectedTeam === TEAMS.NETRAL
            ? 'NETRAL (BUKAN SABOTASE)'
            : 'KARYAWAN JUJUR';

      const logEntry = {
        id: `log_${room.day}_${target.id}`,
        day: room.day,
        type: 'IT_CHECK',
        targetId: target.id,
        targetName: target.name,
        result: detectedTeam,
        summary: `Log server ${target.name} terdeteksi: ${label}.`,
      };

      player.investigationLogs.unshift(logEntry);
      player.nightActionSelection = { targetId: target.id, logEntry };
      room.nightState.submittedIds.add(player.id);

      this.hooks.emitPrivateState(room, player.id);
      this.hooks.broadcastRoomState(room);
      this.checkNightQuickAdvance(room);
      return { ok: true, logEntry };
    }

    if (player.role === ROLES.MENTOR_BAIK) {
      const target = room.players.get(payload.targetId);
      if (!target || target.status !== PLAYER_STATUS.ALIVE) {
        return { ok: false, error: 'Pilih karyawan aktif untuk di-backup.' };
      }
      if (player.lastBackupTargetId && player.lastBackupTargetId === target.id) {
        return {
          ok: false,
          error: 'Tidak bisa mem-backup karyawan yang sama 2 malam berturut-turut.',
        };
      }

      room.nightState.mentorTargetId = target.id;
      room.nightState.submittedIds.add(player.id);
      player.nightActionSelection = { targetId: target.id };

      this.hooks.emitPrivateState(room, player.id);
      this.hooks.broadcastRoomState(room);
      this.checkNightQuickAdvance(room);
      return { ok: true };
    }

    if (player.role === ROLES.ANAK_MAGANG) {
      if (room.nightState.submittedIds.has(player.id)) {
        return { ok: false, error: 'Kamu sudah membandingkan 2 karyawan malam ini.' };
      }
      const targetIds = Array.isArray(payload.targetIds) ? payload.targetIds : [];
      if (targetIds.length !== 2 || targetIds[0] === targetIds[1]) {
        return { ok: false, error: 'Pilih 2 karyawan aktif yang berbeda.' };
      }
      const t1 = room.players.get(targetIds[0]);
      const t2 = room.players.get(targetIds[1]);
      if (
        !t1 ||
        !t2 ||
        t1.status !== PLAYER_STATUS.ALIVE ||
        t2.status !== PLAYER_STATUS.ALIVE ||
        t1.id === player.id ||
        t2.id === player.id
      ) {
        return { ok: false, error: 'Target perbandingan Anak Magang tidak valid.' };
      }

      const team1 = ROLE_META[t1.role].internTeam;
      const team2 = ROLE_META[t2.role].internTeam;
      const sameTeam = team1 === team2;

      const logEntry = {
        id: `magang_${room.day}_${t1.id}_${t2.id}`,
        day: room.day,
        type: 'MAGANG_COMPARE',
        targetIds: [t1.id, t2.id],
        targetNames: [t1.name, t2.name],
        sameTeam,
        summary: sameTeam
          ? `${t1.name} & ${t2.name} berada di SATU KUBU.`
          : `${t1.name} & ${t2.name} berada di BEDA KUBU!`,
      };

      player.investigationLogs.unshift(logEntry);
      player.nightActionSelection = { targetIds: [t1.id, t2.id], logEntry };
      room.nightState.submittedIds.add(player.id);

      this.hooks.emitPrivateState(room, player.id);
      this.hooks.broadcastRoomState(room);
      this.checkNightQuickAdvance(room);
      return { ok: true, logEntry };
    }

    return { ok: false, error: 'Role kamu tidak memiliki skill aktif di Jam Lembur.' };
  }

  markReadyForMorning(room, playerId) {
    if (room.phase !== PHASES.JAM_LEMBUR) return { ok: false, error: 'Bukan fase Jam Lembur.' };
    const player = room.players.get(playerId);
    if (!player || player.status !== PLAYER_STATUS.ALIVE) {
      return { ok: false, error: 'Pemain tidak aktif.' };
    }
    room.nightState.readyForMorningIds.add(playerId);
    this.hooks.emitPrivateState(room, playerId);
    this.hooks.broadcastRoomState(room);
    this.checkNightQuickAdvance(room);
    return { ok: true };
  }

  saveStickyNote(room, playerId, { targetId, tag, text }) {
    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Pemain tidak ditemukan.' };
    if (!room.players.has(targetId)) return { ok: false, error: 'Target tidak ditemukan.' };

    const cleanTag = String(tag || '').trim().slice(0, 24);
    const cleanText = String(text || '').trim().slice(0, 80);

    if (!cleanTag && !cleanText) {
      delete player.stickyNotes[targetId];
    } else {
      player.stickyNotes[targetId] = {
        tag: cleanTag || 'Curiga',
        text: cleanText,
        updatedAt: Date.now(),
      };
    }

    this.hooks.emitPrivateState(room, playerId);
    return { ok: true };
  }

  submitAlumniClue(room, playerId, clueId) {
    if (room.phase !== PHASES.JAM_LEMBUR) {
      return { ok: false, error: 'Voting petunjuk alumni hanya buka saat Jam Lembur.' };
    }
    const player = room.players.get(playerId);
    if (!player || player.status === PLAYER_STATUS.ALIVE) {
      return { ok: false, error: 'Hanya anggota Grup Alumni yang dapat voting petunjuk.' };
    }
    const valid = ALUMNI_CLUES.some((c) => c.id === clueId);
    if (!valid) {
      return { ok: false, error: 'Ikon petunjuk tidak tersedia.' };
    }

    room.nightState.alumniEmojiVotes[playerId] = clueId;
    for (const p of room.players.values()) {
      if (p.status !== PLAYER_STATUS.ALIVE) {
        this.hooks.emitPrivateState(room, p.id);
      }
    }
    return { ok: true };
  }

  checkNightQuickAdvance(room) {
    if (room.phase !== PHASES.JAM_LEMBUR || room.nightState.quickAdvanced) return;

    const alivePlayers = Array.from(room.players.values()).filter(
      (p) => p.status === PLAYER_STATUS.ALIVE
    );

    const serverDown = room.activeEvent?.type === RANDOM_EVENTS.SERVER_DOWN;

    for (const p of alivePlayers) {
      if (!p.isBot && !p.connected) continue;

      const isActiveRole =
        p.role === ROLES.PENJILAT ||
        p.role === ROLES.MENTOR_BAIK ||
        p.role === ROLES.ANAK_MAGANG ||
        (p.role === ROLES.ANAK_IT && !serverDown);

      if (isActiveRole) {
        if (!room.nightState.submittedIds.has(p.id)) return;
      } else {
        if (!room.nightState.readyForMorningIds.has(p.id)) return;
      }
    }

    room.nightState.quickAdvanced = true;
    this.shortCircuitTimer(room, TIMERS.QUICK_ADVANCE, () => {
      this.resolveNightAndStartMorning(room);
    });
  }

  resolveNightAndStartMorning(room) {
    if (room.phase !== PHASES.JAM_LEMBUR) return;
    this.clearPhaseTimers(room);

    // 1. Resolve Penjilat sabotage target
    const voteEntries = Object.values(room.nightState.penjilatVotes);
    let chosenVictimId = null;
    if (voteEntries.length > 0) {
      const counts = {};
      for (const tid of voteEntries) {
        counts[tid] = (counts[tid] || 0) + 1;
      }
      let maxVotes = 0;
      let topTargets = [];
      for (const [tid, c] of Object.entries(counts)) {
        if (c > maxVotes) {
          maxVotes = c;
          topTargets = [tid];
        } else if (c === maxVotes) {
          topTargets.push(tid);
        }
      }
      chosenVictimId = topTargets[Math.floor(Math.random() * topTargets.length)];
    }

    // 2. Check Mentor Baik backup
    const backupId = room.nightState.mentorTargetId;
    const mentor = Array.from(room.players.values()).find(
      (p) => p.role === ROLES.MENTOR_BAIK && p.status === PLAYER_STATUS.ALIVE
    );
    if (mentor) {
      mentor.lastBackupTargetId = backupId || null;
    }

    let victim = null;
    let savedByMentor = false;

    if (chosenVictimId) {
      const targetPlayer = room.players.get(chosenVictimId);
      if (targetPlayer && targetPlayer.status === PLAYER_STATUS.ALIVE) {
        if (backupId && backupId === chosenVictimId) {
          savedByMentor = true;
        } else {
          targetPlayer.status = PLAYER_STATUS.RESIGN;
          targetPlayer.eliminatedDay = room.day;
          targetPlayer.eliminatedReason = 'RESIGN';
          victim = targetPlayer;

          if (!room.telemetry.firstNightVictimId) {
            room.telemetry.firstNightVictimId = targetPlayer.id;
            room.telemetry.firstNightVictimDay = room.day;
          }
        }
      }
    }

    // 3. Resolve Gosip Pantry fact
    if (room.activeEvent?.type === RANDOM_EVENTS.GOSIP_PANTRY) {
      room.activeEvent = {
        ...room.activeEvent,
        fact: this.generateGosipPantryFact(room),
      };
    }

    // 4. Resolve Grup Alumni Clue Icon vote
    const clueVotes = Object.values(room.nightState.alumniEmojiVotes);
    let alumniClue = null;
    if (clueVotes.length > 0) {
      const clueCounts = {};
      for (const cid of clueVotes) {
        clueCounts[cid] = (clueCounts[cid] || 0) + 1;
      }
      const sorted = Object.entries(clueCounts).sort((a, b) => b[1] - a[1]);
      const topClueId = sorted[0][0];
      const meta = ALUMNI_CLUES.find((c) => c.id === topClueId);
      alumniClue = {
        day: room.day,
        iconId: topClueId,
        label: meta ? meta.label : 'Sinyal Alumni',
        votes: sorted[0][1],
      };
      room.bulletinClue = alumniClue;
    }

    // 5. Construct HRD Email Blast
    let subject = `[HRD UPDATE] Ringkasan Operasional Hari ke-${room.day}`;
    let headline = 'Malam Lembur Berlalu Aman';
    let body = 'Tidak ada laporan resign atau insiden burnout dari jam lembur semalam.';
    let outcomeType = 'QUIET';

    if (victim) {
      subject = `[URGENT HRD] Pengunduran Diri Mendadak — ${victim.name}`;
      headline = `${victim.name} Resmi RESIGN karena Burnout!`;
      body = `Tim HRD mengonfirmasi bahwa ${victim.name} (${victim.department}) mengalami sabotase kerjaan berat semalam dan langsung mengajukan surat resign pagi ini. Akun yang bersangkutan telah dipindahkan ke Grup Alumni.`;
      outcomeType = 'RESIGN';
    } else if (savedByMentor) {
      subject = `[HRD INFO] Percobaan Sabotase Berhasil Digagalkan!`;
      headline = 'Kerjaan Berhasil di-BACKUP AMAN oleh Mentor Baik!';
      body =
        'Terdeteksi upaya sabotase file lembur semalam, namun Mentor Baik sigap melakukan backup sehingga seluruh karyawan selamat dan siap mengikuti Rapat Evaluasi hari ini!';
      outcomeType = 'BACKUP_AMAN';
    }

    room.morningReport = {
      day: room.day,
      from: 'HRD Corporate <hrd@sabotasekantor.id>',
      to: 'All Staff <karyawan@sabotasekantor.id>',
      subject,
      headline,
      body,
      outcomeType,
      victimId: victim ? victim.id : null,
      victimName: victim ? victim.name : null,
      event: room.activeEvent,
      alumniClue,
    };

    room.phase = PHASES.EMAIL_BLAST;
    this.addSystemMessage(room, 'public', `EMAIL BLAST HRD: ${headline}`, 'EMAIL');
    if (victim) {
      this.addSystemMessage(
        room,
        'alumni',
        `Selamat datang di Grup Alumni, ${victim.name}! Kamu bisa ikut voting sinyal petunjuk malam nanti.`,
        'ALUMNI'
      );
    }

    this.setPhaseTimer(room, TIMERS.EMAIL_BLAST, () => {
      this.afterEmailBlast(room);
    });

    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);
  }

  afterEmailBlast(room) {
    if (room.phase !== PHASES.EMAIL_BLAST) return;

    const winner = this.checkWinConditions(room, null);
    if (winner) {
      this.transitionToGameOver(room, winner);
      return;
    }

    this.transitionToDay(room);
  }

  transitionToDay(room) {
    this.clearPhaseTimers(room);
    room.phase = PHASES.RAPAT_EVALUASI;
    room.dayVotes = {};
    room.dayVerdict = null;

    const isSidak = room.activeEvent?.type === RANDOM_EVENTS.SIDAK_DIREKSI;
    const duration = isSidak ? TIMERS.RAPAT_EVALUASI_SIDAK : TIMERS.RAPAT_EVALUASI;

    this.addSystemMessage(
      room,
      'public',
      isSidak
        ? `SIDAK DIREKSI! Rapat Evaluasi Hari ke-${room.day} hanya berlangsung ${duration} detik! Segera tentukan siapa yang DI-SP3!`
        : `Rapat Evaluasi Hari ke-${room.day} dibuka (${duration} detik). Diskusikan, CC ke Bos, dan vote target SP3!`,
      isSidak ? 'ALERT' : 'DAY'
    );

    this.setPhaseTimer(room, duration, () => {
      this.resolveDayVoting(room);
    });

    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);

    scheduleDayBotActions(room, this);
  }

  triggerCcKeBos(room, playerId, targetId) {
    if (room.phase !== PHASES.RAPAT_EVALUASI) {
      return { ok: false, error: 'Fitur CC ke Bos hanya aktif saat Rapat Evaluasi.' };
    }
    const accuser = room.players.get(playerId);
    const target = room.players.get(targetId);

    if (!accuser || accuser.status !== PLAYER_STATUS.ALIVE) {
      return { ok: false, error: 'Hanya karyawan aktif yang bisa men-CC ke Bos.' };
    }
    if (!target || target.status !== PLAYER_STATUS.ALIVE || target.id === accuser.id) {
      return { ok: false, error: 'Target CC ke Bos tidak valid.' };
    }

    const now = Date.now();
    if (now - (accuser.lastCcAt || 0) < TIMERS.CC_COOLDOWN_MS) {
      const waitSec = Math.ceil((TIMERS.CC_COOLDOWN_MS - (now - accuser.lastCcAt)) / 1000);
      return { ok: false, error: `Tunggu ${waitSec} detik sebelum CC ke Bos lagi.` };
    }

    accuser.lastCcAt = now;
    if (room.telemetry?.playerStats?.[accuser.id]) {
      room.telemetry.playerStats[accuser.id].ccCount += 1;
    }

    const alert = {
      id: `cc_${crypto.randomBytes(4).toString('hex')}`,
      day: room.day,
      accuserId: accuser.id,
      accuserName: accuser.name,
      targetId: target.id,
      targetName: target.name,
      message: `${accuser.name} men-CC ${target.name} ke Bos!`,
      timestamp: now,
    };

    room.ccHistory.push(alert);
    if (room.ccHistory.length > 30) room.ccHistory.shift();

    this.hooks.emitToRoom(room, 'game:cc_alert', alert);
    this.addSystemMessage(room, 'public', `CC KE BOS: ${alert.message}`, 'CC');
    this.hooks.broadcastRoomState(room);
    return { ok: true, alert };
  }

  submitDayVote(room, playerId, targetId) {
    if (room.phase !== PHASES.RAPAT_EVALUASI) {
      return { ok: false, error: 'Voting SP3 hanya dibuka saat Rapat Evaluasi.' };
    }
    const voter = room.players.get(playerId);
    if (!voter || voter.status !== PLAYER_STATUS.ALIVE) {
      return { ok: false, error: 'Hanya karyawan aktif yang memiliki hak suara.' };
    }

    if (targetId !== 'SKIP') {
      const target = room.players.get(targetId);
      if (!target || target.status !== PLAYER_STATUS.ALIVE) {
        return { ok: false, error: 'Target voting SP3 tidak valid.' };
      }
      if (target.id === voter.id) {
        return { ok: false, error: 'Kamu tidak bisa mengajukan SP3 untuk diri sendiri.' };
      }
    }

    room.dayVotes[voter.id] = targetId;
    this.hooks.broadcastRoomState(room);

    const aliveVoters = Array.from(room.players.values()).filter(
      (p) => p.status === PLAYER_STATUS.ALIVE && (p.isBot || p.connected)
    );
    const allVoted = aliveVoters.length > 0 && aliveVoters.every((p) => Boolean(room.dayVotes[p.id]));
    if (allVoted) {
      this.shortCircuitTimer(room, TIMERS.QUICK_ADVANCE, () => {
        this.resolveDayVoting(room);
      });
    }

    return { ok: true };
  }

  resolveDayVoting(room) {
    if (room.phase !== PHASES.RAPAT_EVALUASI) return;
    this.clearPhaseTimers(room);

    recordDayVoteTelemetry(room, room.dayVotes);

    const tallies = {};
    let skipCount = 0;

    for (const targetId of Object.values(room.dayVotes)) {
      if (targetId === 'SKIP') {
        skipCount += 1;
      } else {
        tallies[targetId] = (tallies[targetId] || 0) + 1;
      }
    }

    let highestId = null;
    let highestVotes = 0;
    let isTie = false;

    for (const [tid, count] of Object.entries(tallies)) {
      if (count > highestVotes) {
        highestVotes = count;
        highestId = tid;
        isTie = false;
      } else if (count === highestVotes) {
        isTie = true;
      }
    }

    let sp3Player = null;
    let nepoSavedPlayer = null;
    if (highestId && !isTie && highestVotes > skipCount) {
      const candidate = room.players.get(highestId);
      if (candidate && candidate.status === PLAYER_STATUS.ALIVE) {
        if (candidate.role === ROLES.ANAK_BOS && !candidate.nepoShieldUsed) {
          // Anak Bos (Nepo Baby) is immune to their FIRST SP3 vote and publicly reveals their role!
          candidate.nepoShieldUsed = true;
          candidate.revealedPublicRole = ROLES.ANAK_BOS;
          nepoSavedPlayer = candidate;
        } else {
          candidate.status = PLAYER_STATUS.SP3;
          candidate.eliminatedDay = room.day;
          candidate.eliminatedReason = 'SP3';
          sp3Player = candidate;
        }
      }
    }

    if (nepoSavedPlayer) {
      room.dayVerdict = {
        type: 'NEPO_SAVED',
        savedId: nepoSavedPlayer.id,
        savedName: nepoSavedPlayer.name,
        votes: highestVotes,
        message: `SP3 DIBATALKAN! ${nepoSavedPlayer.name} ternyata ANAK BOS ("Bapak saya komisaris!") — Kebal SP3 1x dan identitasnya kini terbongkar!`,
      };
      this.addSystemMessage(room, 'public', `INTERVENSI KOMISARIS: ${room.dayVerdict.message}`, 'NEPO');

      room.phaseEndsAt = Date.now() + TIMERS.DAY_VERDICT_PAUSE * 1000;
      room.phaseDuration = TIMERS.DAY_VERDICT_PAUSE;
      this.hooks.broadcastRoomState(room);
      this.hooks.emitAllPrivateStates(room);

      room.verdictTimer = setTimeout(() => {
        room.verdictTimer = null;
        this.transitionToNight(room);
      }, TIMERS.DAY_VERDICT_PAUSE * 1000);
      return;
    }

    if (sp3Player) {
      room.dayVerdict = {
        type: 'SP3',
        eliminatedId: sp3Player.id,
        eliminatedName: sp3Player.name,
        votes: highestVotes,
        message: `${sp3Player.name} resmi DI-SP3 dari perusahaan (${highestVotes} suara)!`,
      };
      this.addSystemMessage(room, 'public', `KEPUTUSAN RAPAT: ${room.dayVerdict.message}`, 'SP3');
      this.transitionToLastWords(room, sp3Player, highestVotes);
      return;
    }

    room.dayVerdict = {
      type: 'NO_SP3',
      eliminatedId: null,
      eliminatedName: null,
      votes: 0,
      message: isTie
        ? 'Suara rapat seri! Tidak ada karyawan yang menerima SP3 hari ini.'
        : 'Rapat memutuskan menunda SP3 hari ini. Semua karyawan lanjut lembur.',
    };
    this.addSystemMessage(room, 'public', `KEPUTUSAN RAPAT: ${room.dayVerdict.message}`, 'INFO');

    room.phaseEndsAt = Date.now() + TIMERS.DAY_VERDICT_PAUSE * 1000;
    room.phaseDuration = TIMERS.DAY_VERDICT_PAUSE;
    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);

    room.verdictTimer = setTimeout(() => {
      room.verdictTimer = null;
      const winner = this.checkWinConditions(room, null);
      if (winner) {
        this.transitionToGameOver(room, winner);
      } else {
        this.transitionToNight(room);
      }
    }, TIMERS.DAY_VERDICT_PAUSE * 1000);
  }

  transitionToLastWords(room, sp3Player, votes) {
    this.clearPhaseTimers(room);
    room.phase = PHASES.LAST_WORDS;
    room.lastWordsState = {
      playerId: sp3Player.id,
      playerName: sp3Player.name,
      avatarId: sp3Player.avatarId,
      department: sp3Player.department,
      employeeCode: sp3Player.employeeCode,
      votes,
      text: '',
      submitted: false,
    };

    this.setPhaseTimer(room, TIMERS.LAST_WORDS, () => {
      this.finishLastWords(room, sp3Player);
    });

    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);

    scheduleLastWordsBotAction(room, sp3Player, this);
  }

  submitLastWords(room, playerId, rawText) {
    if (room.phase !== PHASES.LAST_WORDS || !room.lastWordsState) {
      return { ok: false, error: 'Bukan fase Pesan Terakhir.' };
    }
    if (room.lastWordsState.playerId !== playerId) {
      return {
        ok: false,
        error: 'Hanya karyawan yang terkena DI-SP3 yang dapat menulis Surat Resign.',
      };
    }
    if (room.lastWordsState.submitted) {
      return { ok: false, error: 'Pesan terakhirmu sudah dikirim.' };
    }

    const clean = String(rawText || '').trim().slice(0, 180);
    if (!clean) {
      return { ok: false, error: 'Tulis pesan terakhirmu terlebih dahulu.' };
    }

    room.lastWordsState = {
      ...room.lastWordsState,
      text: clean,
      submitted: true,
    };

    const sp3Player = room.players.get(playerId);
    this.addSystemMessage(
      room,
      'public',
      `SURAT RESIGN ${room.lastWordsState.playerName}: "${clean}"`,
      'LAST_WORDS'
    );

    this.hooks.broadcastRoomState(room);

    this.shortCircuitTimer(room, TIMERS.LAST_WORDS_AFTER_SUBMIT, () => {
      this.finishLastWords(room, sp3Player);
    });

    return { ok: true };
  }

  finishLastWords(room, sp3Player) {
    if (room.phase !== PHASES.LAST_WORDS) return;
    this.clearPhaseTimers(room);

    const target =
      sp3Player || (room.lastWordsState && room.players.get(room.lastWordsState.playerId));
    if (target) {
      this.addSystemMessage(
        room,
        'alumni',
        `${target.name} resmi pindah ke Grup Alumni setelah menyampaikan pesan terakhir!`,
        'ALUMNI'
      );
    }

    room.lastWordsState = null;

    const winner = this.checkWinConditions(room, target);
    if (winner) {
      this.transitionToGameOver(room, winner);
    } else {
      this.transitionToNight(room);
    }
  }

  triggerReaction(room, playerId, reactionId) {
    if (room.phase !== PHASES.RAPAT_EVALUASI && room.phase !== PHASES.LAST_WORDS) {
      return { ok: false, error: 'Reaksi rapat hanya aktif saat Rapat Evaluasi.' };
    }
    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Pemain tidak ditemukan.' };

    const meta = MEETING_REACTIONS.find((r) => r.id === reactionId);
    if (!meta) return { ok: false, error: 'Reaksi tidak valid.' };

    const now = Date.now();
    if (now - (player.lastReactionAt || 0) < TIMERS.REACTION_COOLDOWN_MS) {
      return { ok: false, error: 'Tunggu sebentar sebelum kirim reaksi lagi.' };
    }
    player.lastReactionAt = now;

    const payload = {
      id: `rx_${crypto.randomBytes(4).toString('hex')}`,
      reactionId: meta.id,
      label: meta.label,
      senderId: player.id,
      senderName: player.name,
      xPercent: 14 + Math.floor(Math.random() * 72),
      timestamp: now,
    };

    this.hooks.emitToRoom(room, 'game:reaction', payload);
    return { ok: true, reaction: payload };
  }

  sendSuratKaleng(room, playerId, rawText) {
    if (room.phase !== PHASES.RAPAT_EVALUASI) {
      return { ok: false, error: 'Surat Kaleng hanya bisa dikirim saat Rapat Evaluasi.' };
    }
    const player = room.players.get(playerId);
    if (!player || player.status !== PLAYER_STATUS.ALIVE) {
      return { ok: false, error: 'Hanya karyawan aktif yang dapat mengirim Surat Kaleng.' };
    }
    if (player.usedSuratKaleng) {
      return { ok: false, error: 'Kuota Surat Kaleng kamu (1x per permainan) sudah terpakai.' };
    }
    const text = String(rawText || '').trim().slice(0, 220);
    if (!text) {
      return { ok: false, error: 'Isi Surat Kaleng tidak boleh kosong.' };
    }

    player.usedSuratKaleng = true;

    const msg = {
      id: `anon_${crypto.randomBytes(4).toString('hex')}`,
      channel: 'public',
      senderId: 'KARYAWAN_ANONIM',
      senderName: 'Karyawan Anonim',
      isAnonymous: true,
      isSystem: false,
      text,
      timestamp: Date.now(),
    };

    room.chats.public.push(msg);
    if (room.chats.public.length > 120) {
      room.chats.public.shift();
    }

    this.broadcastChatMessage(room, 'public', msg);
    this.hooks.emitPrivateState(room, player.id);
    return { ok: true, msg };
  }

  /**
   * Rebalanced Win Conditions:
   * 1. Incar Pesangon DI-SP3 => Incar Pesangon solo win.
   * 2. All Penjilat eliminated => Kubu Jujur wins.
   * 3. Alive Penjilat >= Alive Non-Penjilat (Buzzer Kantor NOT counted as Penjilat!)
   *    OR all Kubu Jujur eliminated => Kubu Sabotase wins.
   */
  checkWinConditions(room, sp3PlayerJustEliminated) {
    if (
      sp3PlayerJustEliminated &&
      sp3PlayerJustEliminated.role === ROLES.INCAR_PESANGON
    ) {
      return {
        winnerTeam: TEAMS.NETRAL,
        winnerTitle: 'INCAR PESANGON MENANG SENDIRIAN!',
        winnerSubtitle: `${sp3PlayerJustEliminated.name} sukses memancing emosi rapat hingga DI-SP3 dan membawa pulang pesangon penuh!`,
        winningPlayerIds: [sp3PlayerJustEliminated.id],
      };
    }

    const alive = Array.from(room.players.values()).filter(
      (p) => p.status === PLAYER_STATUS.ALIVE
    );
    const alivePenjilat = alive.filter((p) => p.role === ROLES.PENJILAT);
    const aliveNonPenjilat = alive.filter((p) => p.role !== ROLES.PENJILAT);
    const aliveJujur = alive.filter((p) => p.team === TEAMS.JUJUR);

    if (alivePenjilat.length === 0) {
      return {
        winnerTeam: TEAMS.JUJUR,
        winnerTitle: 'KUBU KARYAWAN JUJUR MENANG!',
        winnerSubtitle:
          'Seluruh Penjilat berhasil dibersihkan dari kantor. Budaya kerja sehat kembali terjaga!',
        winningPlayerIds: Array.from(room.players.values())
          .filter((p) => p.team === TEAMS.JUJUR)
          .map((p) => p.id),
      };
    }

    if (alivePenjilat.length >= aliveNonPenjilat.length || aliveJujur.length === 0) {
      return {
        winnerTeam: TEAMS.SABOTASE,
        winnerTitle: 'KUBU SABOTASE MENGUASAI KANTOR!',
        winnerSubtitle:
          'Para Penjilat dan Buzzer berhasil mendominasi kursi manajemen. Karyawan jujur kalah suara!',
        winningPlayerIds: Array.from(room.players.values())
          .filter((p) => p.team === TEAMS.SABOTASE)
          .map((p) => p.id),
      };
    }

    return null;
  }

  transitionToGameOver(room, winnerInfo) {
    this.clearPhaseTimers(room);
    room.phase = PHASES.GAME_OVER;
    room.phaseEndsAt = null;
    room.phaseDuration = 0;

    // Update persistent room-session Win Streaks & Total Wins!
    const winSet = new Set(winnerInfo.winningPlayerIds || []);
    for (const p of room.players.values()) {
      if (winSet.has(p.id)) {
        p.winStreak = (p.winStreak || 0) + 1;
        p.totalWins = (p.totalWins || 0) + 1;
      } else {
        p.winStreak = 0;
      }
    }

    const awards = calculateEndGameAwards(room);
    room.gameOver = {
      ...winnerInfo,
      awards,
      endedAt: Date.now(),
    };

    this.addSystemMessage(room, 'public', `PERMAINAN SELESAI: ${winnerInfo.winnerTitle}`, 'WIN');
    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);
  }

  sendChatMessage(room, playerId, channel, rawText) {
    const text = String(rawText || '').trim().slice(0, 260);
    if (!text) return { ok: false, error: 'Pesan tidak boleh kosong.' };

    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Pemain tidak ditemukan.' };

    if (channel === 'public') {
      if (
        room.phase !== PHASES.LOBBY &&
        room.phase !== PHASES.GAME_OVER &&
        player.status !== PLAYER_STATUS.ALIVE
      ) {
        return {
          ok: false,
          error: 'Karyawan yang sudah gugur hanya bisa berbicara di Grup Alumni.',
        };
      }
      if (room.phase === PHASES.JAM_LEMBUR) {
        return { ok: false, error: 'Chat kantor umum dikunci saat Jam Lembur.' };
      }
    } else if (channel === 'penjilat') {
      if (player.role !== ROLES.PENJILAT || player.status !== PLAYER_STATUS.ALIVE) {
        return { ok: false, error: 'Akses ditolak: khusus Penjilat yang masih aktif.' };
      }
      if (room.phase !== PHASES.JAM_LEMBUR) {
        return { ok: false, error: 'Chat rahasia Penjilat hanya dibuka saat Jam Lembur.' };
      }
    } else if (channel === 'alumni') {
      if (player.status === PLAYER_STATUS.ALIVE) {
        return { ok: false, error: 'Akses ditolak: khusus anggota Grup Alumni.' };
      }
    } else {
      return { ok: false, error: 'Channel chat tidak valid.' };
    }

    const msg = {
      id: `msg_${crypto.randomBytes(4).toString('hex')}`,
      channel,
      senderId: player.id,
      senderName: player.name,
      avatarId: player.avatarId,
      text,
      isSystem: false,
      timestamp: Date.now(),
    };

    room.chats[channel].push(msg);
    if (room.chats[channel].length > 120) {
      room.chats[channel].shift();
    }

    this.broadcastChatMessage(room, channel, msg);
    return { ok: true, msg };
  }

  resetToLobby(room, requesterId) {
    if (room.hostId !== requesterId) {
      return { ok: false, error: 'Hanya Host yang dapat mengatur ulang ke Lobby.' };
    }
    this.clearPhaseTimers(room);

    room.phase = PHASES.LOBBY;
    room.day = 0;
    room.phaseEndsAt = null;
    room.phaseDuration = 0;
    room.activeEvent = null;
    room.morningReport = null;
    room.dayVerdict = null;
    room.lastWordsState = null;
    room.bulletinClue = null;
    room.ccHistory = [];
    room.dayVotes = {};
    room.nightState = this.roomManager.createEmptyNightState();
    room.chats = { public: [], penjilat: [], alumni: [] };
    room.telemetry = null;
    room.gameOver = null;

    for (const [pid, p] of room.players.entries()) {
      if (!p.isBot && !p.connected) {
        room.players.delete(pid);
        continue;
      }
      p.status = PLAYER_STATUS.ALIVE;
      p.role = null;
      p.team = null;
      p.eliminatedDay = null;
      p.eliminatedReason = null;
      p.lastBackupTargetId = null;
      p.lastCcAt = 0;
      p.lastReactionAt = 0;
      p.usedSuratKaleng = false;
      p.nepoShieldUsed = false;
      p.revealedPublicRole = null;
      p.investigationLogs = [];
      p.stickyNotes = {};
      p.nightActionSelection = null;
    }

    this.roomManager.reassignHostIfNeeded(room);
    this.hooks.broadcastRoomState(room);
    this.hooks.emitAllPrivateStates(room);
    return { ok: true };
  }
}
