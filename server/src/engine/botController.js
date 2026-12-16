import {
  ALUMNI_CLUES,
  PHASES,
  PLAYER_STATUS,
  RANDOM_EVENTS,
  ROLES,
  TEAMS,
} from '../constants/gameConfig.js';

const pickRandom = (arr) => (arr.length ? arr[Math.floor(Math.random() * arr.length)] : null);

export function clearBotTimers(room) {
  if (!room.botTimers) return;
  for (const timer of room.botTimers) {
    clearTimeout(timer);
  }
  room.botTimers = [];
}

function scheduleBot(room, delayMs, fn) {
  const timer = setTimeout(() => {
    try {
      fn();
    } catch (err) {
      console.error('[BotController] Error in scheduled bot action:', err);
    }
  }, delayMs);
  room.botTimers.push(timer);
}

/**
 * Schedules realistic bot actions during JAM_LEMBUR (Night)
 */
export function scheduleNightBotActions(room, engine) {
  clearBotTimers(room);
  const players = Array.from(room.players.values());
  const alivePlayers = players.filter((p) => p.status === PLAYER_STATUS.ALIVE);
  const bots = players.filter((p) => p.isBot);

  const alivePenjilat = alivePlayers.filter((p) => p.role === ROLES.PENJILAT);
  const nonSabotaseTargets = alivePlayers.filter((p) => p.team !== TEAMS.SABOTASE);
  const fallbackTargets = alivePlayers.filter((p) => p.role !== ROLES.PENJILAT);
  const penjilatTargetPool = nonSabotaseTargets.length ? nonSabotaseTargets : fallbackTargets;
  const coordinatedTarget = pickRandom(penjilatTargetPool);

  for (const bot of bots) {
    // Eliminated bots participate in Grup Alumni clue icon voting & chat
    if (bot.status !== PLAYER_STATUS.ALIVE) {
      scheduleBot(room, 1800 + Math.random() * 4500, () => {
        if (room.phase !== PHASES.JAM_LEMBUR) return;
        const chosen = pickRandom(ALUMNI_CLUES);
        if (chosen) {
          engine.submitAlumniClue(room, bot.id, chosen.id);
        }
        if (Math.random() < 0.45) {
          const lines = [
            'Grup alumni rame banget nih, yang masih kerja semangat lembur ya.',
            'Feeling saya kuat banget, pantau yang tadi diam di rapat!',
            'Kirim ikon petunjuk ah biar tim kantor cepat sadar.',
            'Enak juga ya sudah resign, tidak perlu pusing KPI lagi.',
          ];
          engine.sendChatMessage(room, bot.id, 'alumni', pickRandom(lines));
        }
      });
      continue;
    }

    const delay = 1500 + Math.random() * 4200;

    if (bot.role === ROLES.PENJILAT) {
      scheduleBot(room, delay, () => {
        if (room.phase !== PHASES.JAM_LEMBUR || bot.status !== PLAYER_STATUS.ALIVE) return;
        let targetId = coordinatedTarget?.id || null;
        for (const p of alivePenjilat) {
          if (!p.isBot && room.nightState.penjilatVotes[p.id]) {
            targetId = room.nightState.penjilatVotes[p.id];
            break;
          }
        }
        if (targetId) {
          const targetPlayer = room.players.get(targetId);
          engine.submitNightAction(room, bot.id, { targetId });
          if (alivePenjilat.length > 1 && Math.random() < 0.65 && targetPlayer) {
            const lines = [
              `Saya setuju kita bikin ${targetPlayer.name} burnout malam ini.`,
              `Gas sabotase file milik ${targetPlayer.name}, bahaya kalau dibiarkan.`,
              `Deal, target lembur malam ini ${targetPlayer.name}.`,
            ];
            engine.sendChatMessage(room, bot.id, 'penjilat', pickRandom(lines));
          }
        }
      });
    } else if (bot.role === ROLES.ANAK_IT) {
      scheduleBot(room, delay, () => {
        if (room.phase !== PHASES.JAM_LEMBUR || bot.status !== PLAYER_STATUS.ALIVE) return;
        if (room.activeEvent?.type === RANDOM_EVENTS.SERVER_DOWN) {
          engine.markReadyForMorning(room, bot.id);
          return;
        }
        const checkedIds = new Set((bot.investigationLogs || []).map((l) => l.targetId));
        const candidates = alivePlayers.filter((p) => p.id !== bot.id && !checkedIds.has(p.id));
        const fallback = alivePlayers.filter((p) => p.id !== bot.id);
        const target = pickRandom(candidates.length ? candidates : fallback);
        if (target) {
          engine.submitNightAction(room, bot.id, { targetId: target.id });
        }
      });
    } else if (bot.role === ROLES.MENTOR_BAIK) {
      scheduleBot(room, delay, () => {
        if (room.phase !== PHASES.JAM_LEMBUR || bot.status !== PLAYER_STATUS.ALIVE) return;
        const candidates = alivePlayers.filter((p) => p.id !== bot.lastBackupTargetId);
        const target = pickRandom(candidates.length ? candidates : alivePlayers);
        if (target) {
          engine.submitNightAction(room, bot.id, { targetId: target.id });
        }
      });
    } else if (bot.role === ROLES.ANAK_MAGANG) {
      scheduleBot(room, delay, () => {
        if (room.phase !== PHASES.JAM_LEMBUR || bot.status !== PLAYER_STATUS.ALIVE) return;
        const others = alivePlayers.filter((p) => p.id !== bot.id);
        if (others.length >= 2) {
          const first = pickRandom(others);
          const second = pickRandom(others.filter((p) => p.id !== first.id));
          if (first && second) {
            engine.submitNightAction(room, bot.id, { targetIds: [first.id, second.id] });
          }
        } else {
          engine.markReadyForMorning(room, bot.id);
        }
      });
    } else {
      scheduleBot(room, 1200 + Math.random() * 2000, () => {
        if (room.phase !== PHASES.JAM_LEMBUR || bot.status !== PLAYER_STATUS.ALIVE) return;
        engine.markReadyForMorning(room, bot.id);
      });
    }
  }
}

/**
 * Schedules realistic bot discussion, "CC ke Bos" alerts, and SP3 voting during RAPAT_EVALUASI
 */
export function scheduleDayBotActions(room, engine) {
  clearBotTimers(room);
  const alivePlayers = Array.from(room.players.values()).filter(
    (p) => p.status === PLAYER_STATUS.ALIVE
  );
  const aliveBots = alivePlayers.filter((p) => p.isBot);
  const isSidak = room.activeEvent?.type === RANDOM_EVENTS.SIDAK_DIREKSI;
  const timeScale = isSidak ? 0.45 : 1;

  for (const bot of aliveBots) {
    const pickSuspect = () => {
      const others = alivePlayers.filter((p) => p.id !== bot.id);
      if (!others.length) return null;

      if (bot.role === ROLES.ANAK_IT && bot.investigationLogs?.length) {
        const caught = bot.investigationLogs.find(
          (log) =>
            log.result === TEAMS.SABOTASE &&
            others.some((o) => o.id === log.targetId)
        );
        if (caught) return room.players.get(caught.targetId);
      }

      if (bot.role === ROLES.PENJILAT || bot.role === ROLES.BUZZER_KANTOR) {
        const safeTargets = others.filter((p) => p.role !== ROLES.PENJILAT);
        return pickRandom(safeTargets.length ? safeTargets : others);
      }

      return pickRandom(others);
    };

    const suspect = pickSuspect();

    if (suspect && Math.random() < 0.72) {
      const chatDelay = (2500 + Math.random() * 11000) * timeScale;
      scheduleBot(room, chatDelay, () => {
        if (room.phase !== PHASES.RAPAT_EVALUASI || bot.status !== PLAYER_STATUS.ALIVE) return;

        let msg = '';
        if (bot.role === ROLES.INCAR_PESANGON) {
          const jesterLines = [
            'Jujur saja, KPI bulan ini malas banget dikerjakan. SP3 saja sekalian!',
            'Kalian semua mencurigakan, tapi kalau mau vote saya ya silakan saja.',
            'Semalam saya lembur sambil santai, memangnya kenapa?',
          ];
          msg = pickRandom(jesterLines);
        } else if (
          bot.role === ROLES.ANAK_IT &&
          bot.investigationLogs?.some((l) => l.targetId === suspect.id && l.result === TEAMS.SABOTASE)
        ) {
          msg = `Tim! Dari log server semalam, ${suspect.name} terdeteksi aktivitas SABOTASE! Wajib SP3!`;
        } else {
          const generalLines = [
            `Curiga sama ${suspect.name}, dari tadi di rapat kelihatan panik.`,
            `Coba cek hasil kerja ${suspect.name}, jangan-jangan dia Penjilatnya.`,
            `Feeling saya antara ${suspect.name} atau ada yang diam-diam saja nih.`,
            `Ada info dari Anak IT atau Anak Magang hari ini? Saya agak curiga ke ${suspect.name}.`,
            `Menurut saya gerak-gerik ${suspect.name} paling mencurigakan.`,
          ];
          msg = pickRandom(generalLines);
        }

        engine.sendChatMessage(room, bot.id, 'public', msg);

        if (Math.random() < 0.35 && suspect.status === PLAYER_STATUS.ALIVE) {
          engine.triggerCcKeBos(room, bot.id, suspect.id);
        }
      });
    }

    const voteDelay = (5000 + Math.random() * 12000) * timeScale;
    scheduleBot(room, voteDelay, () => {
      if (room.phase !== PHASES.RAPAT_EVALUASI || bot.status !== PLAYER_STATUS.ALIVE) return;

      if (Math.random() < 0.12) {
        engine.submitDayVote(room, bot.id, 'SKIP');
        return;
      }

      const freshSuspect = pickSuspect();
      if (freshSuspect) {
        engine.submitDayVote(room, bot.id, freshSuspect.id);
      } else {
        engine.submitDayVote(room, bot.id, 'SKIP');
      }
    });
  }
}
