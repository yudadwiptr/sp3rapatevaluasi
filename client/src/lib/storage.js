const SESSION_KEY = 'sp3_rapat_evaluasi_session_v1';
const PROFILE_KEY = 'sp3_rapat_evaluasi_profile_v1';

export function saveSession({ roomCode, playerId, playerName }) {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ roomCode, playerId, playerName, savedAt: Date.now() })
    );
  } catch {
    // ignore storage quota issues
  }
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.roomCode || !parsed?.playerId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function saveProfile({ playerName, avatarId, department }) {
  try {
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({ playerName, avatarId, department })
    );
  } catch {
    // ignore
  }
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
