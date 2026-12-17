import assert from 'node:assert/strict';
import {
  PHASES,
  PLAYER_STATUS,
  RANDOM_EVENTS,
  ROLES,
  TEAMS,
  TIMERS,
  getRoleDistribution,
} from '../src/constants/gameConfig.js';
import { RoomManager } from '../src/engine/roomManager.js';
import { GameEngine } from '../src/engine/gameEngine.js';

function createHarness() {
  const roomManager = new RoomManager();
  const emitted = { public: [], private: [], roomEvents: [], directEvents: [] };
  const engine = new GameEngine(roomManager, {
    broadcastRoomState(room) {
      emitted.public.push(roomManager.serializePublicRoom(room));
    },
    emitPrivateState(room, playerId) {
      const p = room.players.get(playerId);
      if (p && !p.isBot) {
        emitted.private.push(roomManager.serializePrivatePlayer(room, p));
      }
    },
    emitAllPrivateStates(room) {
      for (const p of room.players.values()) {
        if (!p.isBot) {
          emitted.private.push(roomManager.serializePrivatePlayer(room, p));
        }
      }
    },
    emitToRoom(_room, eventName, payload) {
      emitted.roomEvents.push({ eventName, payload });
    },
    emitToPlayers(players, eventName, payload) {
      emitted.directEvents.push({
        recipients: players.map((p) => p.id),
        eventName,
        payload,
      });
    },
  });
  return { roomManager, engine, emitted };
}

function setupRoomWithPlayers(roomManager, count) {
  const created = roomManager.createRoom({
    socketId: 'sock_host',
    playerName: 'Host',
  });
  assert.equal(created.ok, true);
  const { room, player: host } = created;
  const players = [host];

  for (let i = 2; i <= count; i += 1) {
    const joined = roomManager.joinRoom({
      socketId: `sock_${i}`,
      roomCode: room.code,
      playerName: `Player${i}`,
    });
    assert.equal(joined.ok, true);
    players.push(joined.player);
  }
  return { room, host, players };
}

function runTests() {
  // 1. Role distribution balancing 5..10 players & minimum 1-minute main phase timers
  assert.ok(TIMERS.JAM_LEMBUR >= 60, 'JAM_LEMBUR must be at least 60s');
  assert.ok(TIMERS.RAPAT_EVALUASI >= 120, 'RAPAT_EVALUASI must be at least 120s');
  assert.ok(TIMERS.RAPAT_EVALUASI_SIDAK >= 60, 'SIDAK_DIREKSI must be at least 60s');
  for (let n = 5; n <= 10; n += 1) {
    const dist = getRoleDistribution(n);
    assert.equal(dist.length, n, `Distribution length for ${n}`);
    assert.equal(dist.includes(ROLES.INCAR_PESANGON), n >= 6, `Incar Pesangon at ${n}`);
    assert.equal(dist.includes(ROLES.ANAK_MAGANG), n >= 7, `Anak Magang at ${n}`);
    assert.equal(dist.includes(ROLES.BUZZER_KANTOR), n >= 8, `Buzzer Kantor at ${n}`);
    assert.equal(dist.includes(ROLES.ANAK_BOS), n >= 9, `Anak Bos at ${n}`);
  }
  console.log('✓ 1. Role distribution 5–10 players (incl. Anak Bos) & 60s+/120s timers verified');

  // 2. Anti-cheat: public state NEVER leaks roles before GAME_OVER
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 8);
    assert.equal(engine.startGame(room, host.id).ok, true);
    assert.equal(room.phase, PHASES.ROLE_REVEAL);

    const pub = roomManager.serializePublicRoom(room);
    for (const p of pub.players) {
      assert.equal(p.role, undefined, 'Public player must NOT expose role');
      assert.equal(p.team, undefined, 'Public player must NOT expose team');
    }

    // Verify Buzzer knows Penjilat, while Karyawan Teladan does NOT
    const buzzer = Array.from(room.players.values()).find((p) => p.role === ROLES.BUZZER_KANTOR);
    const villager = Array.from(room.players.values()).find(
      (p) => p.role === ROLES.KARYAWAN_TELADAN
    );
    const buzzerPriv = roomManager.serializePrivatePlayer(room, buzzer);
    const villagerPriv = roomManager.serializePrivatePlayer(room, villager);
    assert.equal(buzzerPriv.penjilatTeammates.length, 2);
    assert.equal(villagerPriv.penjilatTeammates.length, 0);

    engine.clearPhaseTimers(room);
  }
  console.log('✓ 2. Strict anti-cheat public/private serialization verified');

  // 3. Night abilities: Buzzer reads as JUJUR for Anak IT, Anak Magang compare, Mentor backup saves target
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 8);
    engine.startGame(room, host.id);
    room.forcedEventChance = 0; // Deterministic no random event
    engine.transitionToNight(room);

    const players = Array.from(room.players.values());
    const penjilat = players.filter((p) => p.role === ROLES.PENJILAT);
    const buzzer = players.find((p) => p.role === ROLES.BUZZER_KANTOR);
    const anakIt = players.find((p) => p.role === ROLES.ANAK_IT);
    const mentor = players.find((p) => p.role === ROLES.MENTOR_BAIK);
    const magang = players.find((p) => p.role === ROLES.ANAK_MAGANG);
    const villager = players.find((p) => p.role === ROLES.KARYAWAN_TELADAN);

    // Anak IT inspects Buzzer Kantor -> MUST read as JUJUR!
    const itRes = engine.submitNightAction(room, anakIt.id, { targetId: buzzer.id });
    assert.equal(itRes.ok, true);
    assert.equal(itRes.logEntry.result, TEAMS.JUJUR, 'Buzzer Kantor must appear JUJUR to Anak IT');

    // Anak Magang compares Penjilat & Buzzer -> SATU KUBU!
    const magRes = engine.submitNightAction(room, magang.id, {
      targetIds: [penjilat[0].id, buzzer.id],
    });
    assert.equal(magRes.ok, true);
    assert.equal(magRes.logEntry.sameTeam, true, 'Penjilat & Buzzer should be SATU KUBU');

    // Penjilat targets Villager, Mentor Baik backs up Villager -> Villager survives!
    for (const pj of penjilat) {
      assert.equal(engine.submitNightAction(room, pj.id, { targetId: villager.id }).ok, true);
    }
    assert.equal(engine.submitNightAction(room, mentor.id, { targetId: villager.id }).ok, true);

    engine.resolveNightAndStartMorning(room);
    assert.equal(room.phase, PHASES.EMAIL_BLAST);
    assert.equal(villager.status, PLAYER_STATUS.ALIVE, 'Backed-up victim must survive');
    assert.equal(room.morningReport.outcomeType, 'BACKUP_AMAN');

    // Next night: Mentor CANNOT backup same target twice in a row
    engine.transitionToNight(room);
    const secondBackup = engine.submitNightAction(room, mentor.id, { targetId: villager.id });
    assert.equal(secondBackup.ok, false, 'Mentor cannot backup same player 2 nights in a row');

    // This time Penjilat targets villager unprotected -> villager RESIGNs + becomes Tumbal Proyek!
    for (const pj of penjilat) {
      engine.submitNightAction(room, pj.id, { targetId: villager.id });
    }
    engine.resolveNightAndStartMorning(room);
    assert.equal(villager.status, PLAYER_STATUS.RESIGN);
    assert.equal(room.telemetry.firstNightVictimId, villager.id);

    engine.clearPhaseTimers(room);
  }
  console.log('✓ 3. Night abilities (Buzzer disguise, Anak Magang, Mentor Baik backup) verified');

  // 4. Random Events (SERVER_DOWN, SIDAK_DIREKSI, GOSIP_PANTRY)
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 6);
    engine.startGame(room, host.id);
    room.forcedEventChance = 0;
    engine.transitionToNight(room);

    // Simulate SERVER_DOWN
    room.activeEvent = {
      type: RANDOM_EVENTS.SERVER_DOWN,
      title: 'Server Down',
      description: 'Down',
    };
    const anakIt = Array.from(room.players.values()).find((p) => p.role === ROLES.ANAK_IT);
    const other = Array.from(room.players.values()).find((p) => p.id !== anakIt.id);
    const blocked = engine.submitNightAction(room, anakIt.id, { targetId: other.id });
    assert.equal(blocked.ok, false, 'Anak IT must be blocked during SERVER_DOWN');

    // Simulate SIDAK_DIREKSI -> 30s day timer
    room.activeEvent = { type: RANDOM_EVENTS.SIDAK_DIREKSI, title: 'Sidak', description: '' };
    engine.transitionToDay(room);
    assert.equal(room.phaseDuration, TIMERS.RAPAT_EVALUASI_SIDAK);

    // Verify Gosip Pantry fact accuracy
    const fact = engine.generateGosipPantryFact(room);
    assert.ok(fact.includes('Minimal ada 1 Penjilat'), `Expected Gosip Pantry fact, got: ${fact}`);

    engine.clearPhaseTimers(room);
  }
  console.log('✓ 4. Random Office Events (Server Down, Sidak Direksi, Gosip Pantry) verified');

  // 5. Day CC ke Bos, SP3 Voting, Incar Pesangon Solo Win & Awards
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 6);
    engine.startGame(room, host.id);
    room.forcedEventChance = 0;
    engine.transitionToNight(room);
    engine.resolveNightAndStartMorning(room);
    engine.afterEmailBlast(room);
    assert.equal(room.phase, PHASES.RAPAT_EVALUASI);

    const players = Array.from(room.players.values());
    const jester = players.find((p) => p.role === ROLES.INCAR_PESANGON);
    const voters = players.filter((p) => p.id !== jester.id);

    // CC ke Bos + cooldown check
    const cc1 = engine.triggerCcKeBos(room, voters[0].id, jester.id);
    assert.equal(cc1.ok, true);
    const ccSpam = engine.triggerCcKeBos(room, voters[0].id, jester.id);
    assert.equal(ccSpam.ok, false, 'CC ke Bos cooldown should prevent spam');

    // Vote out Incar Pesangon -> enters LAST_WORDS then immediate solo win!
    for (const v of voters) {
      assert.equal(engine.submitDayVote(room, v.id, jester.id).ok, true);
    }
    assert.equal(engine.submitDayVote(room, jester.id, 'SKIP').ok, true);

    engine.resolveDayVoting(room);
    assert.equal(jester.status, PLAYER_STATUS.SP3);
    assert.equal(room.phase, PHASES.LAST_WORDS, 'SP3 must enter 10s LAST_WORDS phase first');

    // Submit Last Words and verify transition to Incar Pesangon solo win!
    const lwRes = engine.submitLastWords(room, jester.id, 'Makasih pesangonnya guys!');
    assert.equal(lwRes.ok, true);
    assert.equal(room.lastWordsState.text, 'Makasih pesangonnya guys!');
    engine.finishLastWords(room, jester);

    assert.equal(room.phase, PHASES.GAME_OVER);
    assert.equal(room.gameOver.winnerTeam, TEAMS.NETRAL);
    assert.equal(room.gameOver.awards.length, 4);
    assert.equal(room.gameOver.awards.find((a) => a.id === 'karyawan_ghaib').winnerId, jester.id);

    // Verify roles ARE revealed at GAME_OVER
    const endPub = roomManager.serializePublicRoom(room);
    assert.ok(endPub.players.every((p) => Boolean(p.role)));

    engine.clearPhaseTimers(room);
  }
  console.log('✓ 5. CC ke Bos, SP3 Voting, Last Words, Incar Pesangon Solo Win & Awards verified');

  // 5b. Surat Kaleng (1x anonymous) & Live Meeting Reactions
  {
    const { roomManager, engine, emitted } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 5);
    engine.startGame(room, host.id);
    room.forcedEventChance = 0;
    engine.transitionToNight(room);
    engine.resolveNightAndStartMorning(room);
    engine.afterEmailBlast(room);
    assert.equal(room.phase, PHASES.RAPAT_EVALUASI);

    // Surat Kaleng works once and never exposes sender ID/name
    const sk1 = engine.sendSuratKaleng(room, host.id, 'Log IT menunjukkan ada sabotase!');
    assert.equal(sk1.ok, true);
    assert.equal(sk1.msg.isAnonymous, true);
    assert.equal(sk1.msg.senderName, 'Karyawan Anonim');
    assert.notEqual(sk1.msg.senderId, host.id);
    const sk2 = engine.sendSuratKaleng(room, host.id, 'Kirim kedua kali');
    assert.equal(sk2.ok, false, 'Surat Kaleng must be strictly 1x per game');

    // Live Reactions + cooldown
    const rx1 = engine.triggerReaction(room, host.id, 'red_flag');
    assert.equal(rx1.ok, true);
    assert.ok(emitted.roomEvents.some((e) => e.eventName === 'game:reaction'));
    const rxSpam = engine.triggerReaction(room, host.id, 'ngakak');
    assert.equal(rxSpam.ok, false, 'Reaction rate-limit must block rapid spam');

    engine.clearPhaseTimers(room);
  }
  console.log('✓ 5b. Surat Kaleng (1x anonymous) & Live Meeting Reactions verified');

  // 6. Auto-reconnect & Grup Alumni Emoji Voting
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 5);
    engine.startGame(room, host.id);
    room.forcedEventChance = 0;

    // Host disconnects & reconnects with new socketId
    roomManager.handleDisconnect('sock_host');
    assert.equal(host.connected, false);
    const reconnected = roomManager.reconnectPlayer({
      socketId: 'sock_host_new',
      roomCode: room.code,
      playerId: host.id,
    });
    assert.equal(reconnected.ok, true);
    assert.equal(host.connected, true);
    assert.equal(host.socketId, 'sock_host_new');

    // Eliminate a player & verify Grup Alumni clue voting works at night
    const victim = Array.from(room.players.values()).find((p) => p.role !== ROLES.PENJILAT);
    victim.status = PLAYER_STATUS.RESIGN;
    engine.transitionToNight(room);
    const clueRes = engine.submitAlumniClue(room, victim.id, 'wolf');
    assert.equal(clueRes.ok, true);
    engine.resolveNightAndStartMorning(room);
    assert.equal(room.bulletinClue.iconId, 'wolf');

    engine.clearPhaseTimers(room);
  }
  console.log('✓ 6. Auto-reconnect & Grup Alumni Clue Icon Voting verified');

  // 7. Rebalanced 8-player Sabotase win condition (Buzzer NOT counted in Penjilat win ratio)
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 8);
    engine.startGame(room, host.id);
    const jujurPlayers = Array.from(room.players.values()).filter((p) => p.team === TEAMS.JUJUR);
    // Eliminate 2 Jujur (e.g., Night 1 + Night 2) => 2 Penjilat vs 4 others (2 Jujur + 1 Incar + 1 Buzzer)
    jujurPlayers[0].status = PLAYER_STATUS.RESIGN;
    jujurPlayers[1].status = PLAYER_STATUS.RESIGN;
    assert.equal(
      engine.checkWinConditions(room, null),
      null,
      '8-player match must NOT end after only 2 Jujur casualties!'
    );

    // Eliminate 2 more non-Penjilat => 2 Penjilat vs 2 others => NOW Sabotase wins!
    jujurPlayers[2].status = PLAYER_STATUS.SP3;
    const jester = Array.from(room.players.values()).find((p) => p.role === ROLES.INCAR_PESANGON);
    jester.status = PLAYER_STATUS.RESIGN;
    const win = engine.checkWinConditions(room, null);
    assert.equal(win?.winnerTeam, TEAMS.SABOTASE);

    // Rematch flow works cleanly from GAME_OVER & preserves Win Streaks!
    engine.transitionToGameOver(room, win);
    const sabotaseWinners = Array.from(room.players.values()).filter((p) => p.team === TEAMS.SABOTASE);
    assert.ok(sabotaseWinners.every((p) => p.winStreak === 1 && p.totalWins === 1));
    assert.equal(engine.rematchGame(room, host.id).ok, true);
    assert.equal(room.phase, PHASES.ROLE_REVEAL);
    assert.ok(sabotaseWinners.every((p) => p.winStreak === 1), 'Win streaks must persist across rematch');
    engine.clearPhaseTimers(room);
  }
  console.log('✓ 7. 8-player Sabotase balance, persistent Win Streak & instant Rematch verified');

  // 7b. Anak Bos (Nepo Baby) 1x SP3 immunity, public identity reveal, and 2nd SP3 vulnerability
  {
    const { roomManager, engine } = createHarness();
    const { room, host } = setupRoomWithPlayers(roomManager, 9);
    engine.startGame(room, host.id);
    room.forcedEventChance = 0;
    engine.transitionToNight(room);
    engine.resolveNightAndStartMorning(room);
    engine.afterEmailBlast(room);

    const players = Array.from(room.players.values());
    const anakBos = players.find((p) => p.role === ROLES.ANAK_BOS);
    assert.ok(anakBos, '9-player match must include Anak Bos');
    const voters = players.filter((p) => p.id !== anakBos.id);

    // First SP3 vote against Anak Bos -> SURVIVES & publicly reveals role!
    for (const v of voters.slice(0, 5)) {
      engine.submitDayVote(room, v.id, anakBos.id);
    }
    engine.resolveDayVoting(room);
    assert.equal(anakBos.status, PLAYER_STATUS.ALIVE, 'Anak Bos must survive first SP3 vote');
    assert.equal(anakBos.nepoShieldUsed, true);
    assert.equal(anakBos.revealedPublicRole, ROLES.ANAK_BOS);
    assert.equal(room.dayVerdict.type, 'NEPO_SAVED');

    // Public serializer exposes revealedPublicRole ONLY for revealed Anak Bos
    const pub = roomManager.serializePublicRoom(room);
    const pubBos = pub.players.find((p) => p.id === anakBos.id);
    assert.equal(pubBos.revealedPublicRole, ROLES.ANAK_BOS);
    assert.equal(pubBos.role, undefined);

    // Second SP3 vote against Anak Bos -> shield used, now gets DI-SP3 normally!
    engine.transitionToDay(room);
    for (const v of voters.slice(0, 5)) {
      engine.submitDayVote(room, v.id, anakBos.id);
    }
    engine.resolveDayVoting(room);
    assert.equal(anakBos.status, PLAYER_STATUS.SP3, 'Anak Bos must be eliminated on 2nd SP3');
    assert.equal(room.phase, PHASES.LAST_WORDS);
    engine.clearPhaseTimers(room);
  }
  console.log('✓ 7b. Anak Bos (Nepo Baby 1x SP3 Immunity + Public Reveal) verified');

  // 8. Add Bot solo testing flow
  {
    const { roomManager, engine } = createHarness();
    const created = roomManager.createRoom({ socketId: 'solo_1', playerName: 'Tester' });
    for (let i = 0; i < 4; i += 1) {
      assert.equal(roomManager.addBot(created.room.code, created.player.id).ok, true);
    }
    assert.equal(created.room.players.size, 5);
    assert.equal(engine.startGame(created.room, created.player.id).ok, true);
    engine.clearPhaseTimers(created.room);
  }
  console.log('✓ 8. Tambah Bot solo testing flow verified');

  console.log('\nALL BACKEND ENGINE TESTS PASSED!');
}

runTests();
