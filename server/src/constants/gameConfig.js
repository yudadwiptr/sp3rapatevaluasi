export const PHASES = {
  LOBBY: 'LOBBY',
  ROLE_REVEAL: 'ROLE_REVEAL',
  JAM_LEMBUR: 'JAM_LEMBUR',
  EMAIL_BLAST: 'EMAIL_BLAST',
  RAPAT_EVALUASI: 'RAPAT_EVALUASI',
  LAST_WORDS: 'LAST_WORDS',
  GAME_OVER: 'GAME_OVER',
};

export const ROLES = {
  PENJILAT: 'PENJILAT',
  BUZZER_KANTOR: 'BUZZER_KANTOR',
  ANAK_IT: 'ANAK_IT',
  MENTOR_BAIK: 'MENTOR_BAIK',
  ANAK_MAGANG: 'ANAK_MAGANG',
  ANAK_BOS: 'ANAK_BOS',
  KARYAWAN_TELADAN: 'KARYAWAN_TELADAN',
  INCAR_PESANGON: 'INCAR_PESANGON',
};

export const TEAMS = {
  SABOTASE: 'SABOTASE',
  JUJUR: 'JUJUR',
  NETRAL: 'NETRAL',
};

export const PLAYER_STATUS = {
  ALIVE: 'ALIVE',
  SP3: 'SP3',
  RESIGN: 'RESIGN',
};

export const RANDOM_EVENTS = {
  SERVER_DOWN: 'SERVER_DOWN',
  SIDAK_DIREKSI: 'SIDAK_DIREKSI',
  GOSIP_PANTRY: 'GOSIP_PANTRY',
};

export const RANDOM_EVENT_CHANCE = 0.25;

export const TIMERS = {
  ROLE_REVEAL: 10,
  JAM_LEMBUR: 60,
  EMAIL_BLAST: 10,
  RAPAT_EVALUASI: 120,
  RAPAT_EVALUASI_SIDAK: 60,
  LAST_WORDS: 15,
  LAST_WORDS_AFTER_SUBMIT: 4,
  DAY_VERDICT_PAUSE: 5,
  QUICK_ADVANCE: 4,
  CC_COOLDOWN_MS: 5000,
  REACTION_COOLDOWN_MS: 1200,
};

export const MEETING_REACTIONS = [
  { id: 'red_flag', label: 'Red Flag' },
  { id: 'ngakak', label: 'Ngakak' },
  { id: 'curiga', label: 'Curiga' },
  { id: 'setuju', label: 'Setuju' },
  { id: 'nyimak', label: 'Nyimak' },
];

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;

export const ROLE_META = {
  [ROLES.PENJILAT]: {
    id: ROLES.PENJILAT,
    name: 'Penjilat',
    team: TEAMS.SABOTASE,
    seerResult: TEAMS.SABOTASE,
    internTeam: TEAMS.SABOTASE,
    subtitle: 'Kubu Sabotase',
    description:
      'Bangun saat Jam Lembur, berdiskusi di chat rahasia sesama Penjilat, dan sepakat memilih 1 target untuk disabotase hingga burnout/resign.',
  },
  [ROLES.BUZZER_KANTOR]: {
    id: ROLES.BUZZER_KANTOR,
    name: 'Buzzer Kantor',
    team: TEAMS.SABOTASE,
    seerResult: TEAMS.JUJUR, // Terbaca sebagai Karyawan Jujur oleh Anak IT!
    internTeam: TEAMS.SABOTASE,
    subtitle: 'Kubu Sabotase (Minion)',
    description:
      'Tahu siapa saja Penjilatnya, tidak ikut memilih korban lembur, dan terbaca sebagai "Karyawan Jujur" jika dicek Anak IT. Lindungi Penjilat saat rapat!',
  },
  [ROLES.ANAK_IT]: {
    id: ROLES.ANAK_IT,
    name: 'Anak IT',
    team: TEAMS.JUJUR,
    seerResult: TEAMS.JUJUR,
    internTeam: TEAMS.JUJUR,
    subtitle: 'Kubu Jujur (Seer)',
    description:
      'Di Jam Lembur, cek log server 1 karyawan untuk mengetahui kubunya (Jujur / Sabotase). Waspada Buzzer Kantor dan gangguan Server Down!',
  },
  [ROLES.MENTOR_BAIK]: {
    id: ROLES.MENTOR_BAIK,
    name: 'Mentor Baik',
    team: TEAMS.JUJUR,
    seerResult: TEAMS.JUJUR,
    internTeam: TEAMS.JUJUR,
    subtitle: 'Kubu Jujur (Doctor)',
    description:
      'Di Jam Lembur, pilih 1 karyawan untuk di-backup pekerjaannya agar kebal dari sabotase malam itu. Tidak bisa mem-backup orang yang sama 2 malam berturut-turut.',
  },
  [ROLES.ANAK_MAGANG]: {
    id: ROLES.ANAK_MAGANG,
    name: 'Anak Magang',
    team: TEAMS.JUJUR,
    seerResult: TEAMS.JUJUR,
    internTeam: TEAMS.JUJUR,
    subtitle: 'Kubu Jujur (Informan)',
    description:
      'Di Jam Lembur, amati 2 karyawan sekaligus untuk mengetahui apakah keduanya berada di "Satu Kubu" atau "Beda Kubu".',
  },
  [ROLES.ANAK_BOS]: {
    id: ROLES.ANAK_BOS,
    name: 'Anak Bos',
    team: TEAMS.JUJUR,
    seerResult: TEAMS.JUJUR,
    internTeam: TEAMS.JUJUR,
    subtitle: 'Kubu Jujur (Kebal SP3 1x)',
    description:
      'Pewaris perusahaan yang kebal DI-SP3 sebanyak 1 kali! Saat pertama kali terkena vote SP3, keputusan langsung dibatalkan dan identitasnya terbongkar ke seluruh kantor.',
  },
  [ROLES.KARYAWAN_TELADAN]: {
    id: ROLES.KARYAWAN_TELADAN,
    name: 'Karyawan Teladan',
    team: TEAMS.JUJUR,
    seerResult: TEAMS.JUJUR,
    internTeam: TEAMS.JUJUR,
    subtitle: 'Kubu Jujur',
    description:
      'Karyawan jujur andalan divisi. Tidak memiliki skill malam, tetapi dapat menempelkan sticky note "Curiga" pribadi pada ID Card pemain lain selama Jam Lembur.',
  },
  [ROLES.INCAR_PESANGON]: {
    id: ROLES.INCAR_PESANGON,
    name: 'Incar Pesangon',
    team: TEAMS.NETRAL,
    seerResult: TEAMS.NETRAL,
    internTeam: TEAMS.NETRAL,
    subtitle: 'Kubu Netral (Solo)',
    description:
      'Pancing emosi rekan kerja agar kamu DI-SP3 saat Rapat Evaluasi. Jika berhasil di-SP3, kamu langsung menang sendirian membawa pulang pesangon penuh!',
  },
};

/**
 * Balanced role distribution for 5–10 players:
 * - 6+ players: Incar Pesangon activates
 * - 7+ players: Anak Magang activates
 * - 8+ players: Buzzer Kantor activates
 * Note: Sabotase win condition checks alivePenjilat >= aliveNonPenjilat
 * (Buzzer Kantor does NOT count toward Penjilat's parity win ratio).
 */
export function getRoleDistribution(playerCount) {
  const configs = {
    5: [
      ROLES.PENJILAT,
      ROLES.ANAK_IT,
      ROLES.MENTOR_BAIK,
      ROLES.KARYAWAN_TELADAN,
      ROLES.KARYAWAN_TELADAN,
    ],
    6: [
      ROLES.PENJILAT,
      ROLES.ANAK_IT,
      ROLES.MENTOR_BAIK,
      ROLES.INCAR_PESANGON,
      ROLES.KARYAWAN_TELADAN,
      ROLES.KARYAWAN_TELADAN,
    ],
    7: [
      ROLES.PENJILAT,
      ROLES.PENJILAT,
      ROLES.ANAK_IT,
      ROLES.MENTOR_BAIK,
      ROLES.ANAK_MAGANG,
      ROLES.INCAR_PESANGON,
      ROLES.KARYAWAN_TELADAN,
    ],
    8: [
      ROLES.PENJILAT,
      ROLES.PENJILAT,
      ROLES.BUZZER_KANTOR,
      ROLES.ANAK_IT,
      ROLES.MENTOR_BAIK,
      ROLES.ANAK_MAGANG,
      ROLES.INCAR_PESANGON,
      ROLES.KARYAWAN_TELADAN,
    ],
    9: [
      ROLES.PENJILAT,
      ROLES.PENJILAT,
      ROLES.BUZZER_KANTOR,
      ROLES.ANAK_IT,
      ROLES.MENTOR_BAIK,
      ROLES.ANAK_MAGANG,
      ROLES.ANAK_BOS,
      ROLES.INCAR_PESANGON,
      ROLES.KARYAWAN_TELADAN,
    ],
    10: [
      ROLES.PENJILAT,
      ROLES.PENJILAT,
      ROLES.PENJILAT,
      ROLES.BUZZER_KANTOR,
      ROLES.ANAK_IT,
      ROLES.MENTOR_BAIK,
      ROLES.ANAK_MAGANG,
      ROLES.ANAK_BOS,
      ROLES.INCAR_PESANGON,
      ROLES.KARYAWAN_TELADAN,
    ],
  };

  return configs[playerCount] ? [...configs[playerCount]] : null;
}

/**
 * Clean vector icon keys for Grup Alumni clue voting (no Unicode emojis!)
 */
export const ALUMNI_CLUES = [
  { id: 'wolf', label: 'Awas Penjilat' },
  { id: 'mask', label: 'Muka Dua' },
  { id: 'eye', label: 'Pantau Terus' },
  { id: 'flame', label: 'Sabotase Panas' },
  { id: 'terminal', label: 'Percaya Anak IT' },
  { id: 'shield', label: 'Aman Ter-backup' },
  { id: 'jester', label: 'Jebakan Pesangon' },
  { id: 'siren', label: 'Darurat SP3' },
  { id: 'coffee', label: 'Gosip Pantry' },
  { id: 'mute', label: 'Ada yang Diam' },
];

export const DEPARTMENTS = [
  'Product',
  'Tech Ops',
  'Finance',
  'HR & GA',
  'Marketing',
  'Legal',
  'Business',
  'Creative',
];

export const BOT_PROFILES = [
  { name: 'Budi Excel', department: 'Finance', avatarId: 1 },
  { name: 'Siti Canva', department: 'Creative', avatarId: 2 },
  { name: 'Rudi Zoom', department: 'Product', avatarId: 3 },
  { name: 'Dina Revisi', department: 'Marketing', avatarId: 4 },
  { name: 'Agus Lembur', department: 'Tech Ops', avatarId: 5 },
  { name: 'Rina HRD', department: 'HR & GA', avatarId: 6 },
  { name: 'Tono Pantry', department: 'Business', avatarId: 7 },
  { name: 'Wati KPI', department: 'Legal', avatarId: 8 },
  { name: 'Dedi Deadline', department: 'Tech Ops', avatarId: 9 },
  { name: 'Lina Pitchdeck', department: 'Marketing', avatarId: 10 },
];

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
