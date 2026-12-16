import { ROLES, TEAMS } from '../constants/gameConfig.js';

/**
 * Computes End-Game Awards automatically from room match telemetry:
 * - Tumbal Proyek: First player eliminated on Night 1 (or earliest night casualty)
 * - Tukang Fitnah: Most frequently voted to SP3 fellow Kubu Jujur players
 * - Detektif Pantry: Most accurately voted to SP3 Penjilat (or Kubu Sabotase)
 * - Karyawan Ghaib: Most frequently abstained / did not cast a player vote
 * Uses crisp SVG icon keys instead of emojis.
 */
export function calculateEndGameAwards(room) {
  const players = Array.from(room.players.values());
  const telemetry = room.telemetry;
  const awards = [];

  // 1. Tumbal Proyek
  let tumbalPlayer = null;
  if (telemetry.firstNightVictimId && room.players.has(telemetry.firstNightVictimId)) {
    tumbalPlayer = room.players.get(telemetry.firstNightVictimId);
  }
  awards.push({
    id: 'tumbal_proyek',
    title: 'Tumbal Proyek',
    icon: 'tumbal',
    winnerId: tumbalPlayer ? tumbalPlayer.id : null,
    winnerName: tumbalPlayer ? tumbalPlayer.name : 'Tidak Ada',
    winnerRole: tumbalPlayer ? tumbalPlayer.role : null,
    reason: tumbalPlayer
      ? `Langsung tumbang burnout di malam ${telemetry.firstNightVictimDay || 1} sebelum sempat ikut rapat.`
      : 'Semua karyawan berhasil bertahan dari sabotase malam pertama.',
  });

  // 2. Tukang Fitnah
  let tukangFitnah = null;
  let maxJujurVotes = 0;
  for (const p of players) {
    const stats = telemetry.playerStats[p.id];
    if (!stats) continue;
    const score = stats.votesAgainstJujur;
    const preferTie =
      score === maxJujurVotes &&
      score > 0 &&
      tukangFitnah &&
      p.team === TEAMS.JUJUR &&
      tukangFitnah.team !== TEAMS.JUJUR;
    if (score > maxJujurVotes || preferTie) {
      maxJujurVotes = score;
      tukangFitnah = p;
    }
  }
  awards.push({
    id: 'tukang_fitnah',
    title: 'Tukang Fitnah',
    icon: 'fitnah',
    winnerId: tukangFitnah ? tukangFitnah.id : null,
    winnerName: tukangFitnah ? tukangFitnah.name : 'Belum Terbukti',
    winnerRole: tukangFitnah ? tukangFitnah.role : null,
    reason: tukangFitnah
      ? `Paling sering nge-vote sesama Kubu Jujur (${maxJujurVotes}x salah tuduh saat rapat).`
      : 'Rapat berjalan damai tanpa salah tuduh ke Karyawan Jujur.',
  });

  // 3. Detektif Pantry
  let detektif = null;
  let bestDetektifScore = 0;
  for (const p of players) {
    const stats = telemetry.playerStats[p.id];
    if (!stats) continue;
    const weightedScore = stats.votesAgainstPenjilat * 10 + stats.votesAgainstSabotase;
    if (weightedScore > bestDetektifScore) {
      bestDetektifScore = weightedScore;
      detektif = p;
    }
  }
  const detektifStats = detektif ? telemetry.playerStats[detektif.id] : null;
  awards.push({
    id: 'detektif_pantry',
    title: 'Detektif Pantry',
    icon: 'detektif',
    winnerId: detektif ? detektif.id : null,
    winnerName: detektif ? detektif.name : 'Belum Terbukti',
    winnerRole: detektif ? detektif.role : null,
    reason: detektif
      ? `Insting paling tajam! Tepat mengincar Penjilat sebanyak ${detektifStats.votesAgainstPenjilat}x.`
      : 'Para Penjilat terlalu licin dan lolos dari radar voting.',
  });

  // 4. Karyawan Ghaib
  let ghaib = null;
  let maxSkips = 0;
  for (const p of players) {
    const stats = telemetry.playerStats[p.id];
    if (!stats) continue;
    if (stats.skippedVotes > maxSkips) {
      maxSkips = stats.skippedVotes;
      ghaib = p;
    }
  }
  awards.push({
    id: 'karyawan_ghaib',
    title: 'Karyawan Ghaib',
    icon: 'ghaib',
    winnerId: ghaib ? ghaib.id : null,
    winnerName: ghaib ? ghaib.name : 'Nihil (Rajin Semua)',
    winnerRole: ghaib ? ghaib.role : null,
    reason: ghaib
      ? `Paling sering absen atau abstain saat voting SP3 (${maxSkips}x tidak memilih target).`
      : 'Seluruh karyawan aktif hadir dan rajin memilih di setiap rapat.',
  });

  return awards;
}

export function createInitialTelemetry(players) {
  const playerStats = {};
  for (const p of players) {
    playerStats[p.id] = {
      votesAgainstJujur: 0,
      votesAgainstPenjilat: 0,
      votesAgainstSabotase: 0,
      skippedVotes: 0,
      ccCount: 0,
    };
  }
  return {
    firstNightVictimId: null,
    firstNightVictimDay: null,
    playerStats,
  };
}

export function recordDayVoteTelemetry(room, votesMap) {
  for (const p of room.players.values()) {
    if (p.status !== 'ALIVE') continue;
    const stats = room.telemetry.playerStats[p.id];
    if (!stats) continue;

    const targetId = votesMap[p.id];
    if (!targetId || targetId === 'SKIP') {
      stats.skippedVotes += 1;
      continue;
    }

    const target = room.players.get(targetId);
    if (!target) continue;

    if (target.team === TEAMS.JUJUR) {
      stats.votesAgainstJujur += 1;
    }
    if (target.role === ROLES.PENJILAT) {
      stats.votesAgainstPenjilat += 1;
    }
    if (target.team === TEAMS.SABOTASE) {
      stats.votesAgainstSabotase += 1;
    }
  }
}
