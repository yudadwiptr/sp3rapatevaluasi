const AUDIO_PREFS_KEY = 'bukan_penjilat_audio_prefs_v1';

const SOUND_FILES = {
  stamp: '/sounds/stamp.mp3',
  emailBlast: '/sounds/email-blast.mp3',
  ccBos: '/sounds/cc-bos.mp3',
  roleReveal: '/sounds/role-reveal.mp3',
  tick: '/sounds/tick.mp3',
  eventAlert: '/sounds/event-alert.mp3',
  chatPop: '/sounds/chat-pop.mp3',
  winJujur: '/sounds/win-jujur.mp3',
  winSabotase: '/sounds/win-sabotase.mp3',
  winPesangon: '/sounds/win-pesangon.mp3',
  // Supporting subtle UI cues
  join: '/sounds/join.mp3',
  vote: '/sounds/vote.mp3',
  action: '/sounds/action.mp3',
  itLog: '/sounds/it-log.mp3',
  sticky: '/sounds/sticky.mp3',
  dayBell: '/sounds/day-bell.mp3',
  reaction: '/sounds/reaction.mp3',
  suratKaleng: '/sounds/surat-kaleng.mp3',
  lastWords: '/sounds/last-words.mp3',
  nepoSaved: '/sounds/nepo-saved.mp3',
};

const BGM_FILES = {
  night: '/sounds/bgm-night.mp3',
  day: '/sounds/bgm-day.mp3',
};

function loadPrefs() {
  const defaults = {
    isMuted: false,
    isBgmMuted: false,
    sfxVolume: 0.55, // Recommended 0.5 - 0.6
    bgmVolume: 0.13, // Recommended 0.12 - 0.15 (Discord voice-call friendly)
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      isMuted: Boolean(parsed.isMuted),
      isBgmMuted: Boolean(parsed.isBgmMuted),
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.sfxVolume))
          : defaults.sfxVolume,
      bgmVolume:
        typeof parsed.bgmVolume === 'number'
          ? Math.min(0.4, Math.max(0, parsed.bgmVolume))
          : defaults.bgmVolume,
    };
  } catch {
    return defaults;
  }
}

class SoundManager {
  constructor() {
    const prefs = loadPrefs();
    this.isMuted = prefs.isMuted;
    this.isBgmMuted = prefs.isBgmMuted;
    this.sfxVolume = prefs.sfxVolume;
    this.bgmVolume = prefs.bgmVolume;

    this.ctx = null;
    this.unlocked = false;
    this.listeners = new Set();

    // Hybrid MP3 cache: key -> AudioBuffer | 'missing' | Promise
    this.bufferCache = new Map();

    // Throttling & overlap prevention
    this.lastPlayedAt = new Map();
    this.tickParity = false;

    // Single-track BGM controller
    this.desiredBgm = null; // null | 'night' | 'day'
    this.activeBgm = null; // { track, gainNode, stopFn }
    this.bgmTransitionId = 0;

    this.bindAutoplayUnlock();
  }

  bindAutoplayUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.unlocked = true;

      // Start any BGM that was queued before the first user interaction
      if (this.desiredBgm && (!this.activeBgm || this.activeBgm.track !== this.desiredBgm)) {
        this.applyBgm(this.desiredBgm);
      }

      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
    };

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    window.addEventListener('touchstart', unlock, true);
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!this.ctx) {
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  savePrefs() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(
        AUDIO_PREFS_KEY,
        JSON.stringify({
          isMuted: this.isMuted,
          isBgmMuted: this.isBgmMuted,
          sfxVolume: this.sfxVolume,
          bgmVolume: this.bgmVolume,
        })
      );
    } catch {
      // ignore quota errors
    }
  }

  getState() {
    return {
      isMuted: this.isMuted,
      isBgmMuted: this.isBgmMuted,
      sfxVolume: this.sfxVolume,
      bgmVolume: this.bgmVolume,
      currentBgm: this.desiredBgm,
    };
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const state = this.getState();
    for (const fn of this.listeners) {
      try {
        fn(state);
      } catch {
        // ignore subscriber errors
      }
    }
  }

  setMuted(val) {
    this.isMuted = Boolean(val);
    this.savePrefs();
    this.syncBgmGain();
    this.notify();
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
  }

  setBgmMuted(val) {
    this.isBgmMuted = Boolean(val);
    this.savePrefs();
    this.syncBgmGain();
    this.notify();
  }

  toggleBgmMute() {
    this.setBgmMuted(!this.isBgmMuted);
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.min(1, Math.max(0, Number(vol) || 0));
    this.savePrefs();
    this.notify();
  }

  setBgmVolume(vol) {
    this.bgmVolume = Math.min(0.4, Math.max(0, Number(vol) || 0));
    this.savePrefs();
    this.syncBgmGain();
    this.notify();
  }

  /**
   * Attempts to fetch and decode an MP3 once; caches 'missing' if unavailable or SPA HTML fallback.
   */
  async loadAudioBuffer(cacheKey, url) {
    if (!url) return null;
    const cached = this.bufferCache.get(cacheKey);
    if (cached === 'missing') return null;
    if (cached instanceof AudioBuffer) return cached;
    if (cached && typeof cached.then === 'function') return cached;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const res = await fetch(url, { method: 'GET' });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        // Guard against Vite/Vercel SPA rewrite returning index.html with 200 OK
        if (!res.ok || ct.includes('text/html') || ct.includes('application/json')) {
          this.bufferCache.set(cacheKey, 'missing');
          return null;
        }
        const arrayBuf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        this.bufferCache.set(cacheKey, decoded);
        return decoded;
      } catch {
        this.bufferCache.set(cacheKey, 'missing');
        return null;
      }
    })();

    this.bufferCache.set(cacheKey, promise);
    return promise;
  }

  /**
   * Public SFX trigger (hybrid: MP3 from /sounds/*.mp3 first, instant Web Audio API synth fallback).
   */
  play(key) {
    if (this.isMuted || this.sfxVolume <= 0.001) return;

    // Anti-overlap throttle per sound type
    const now = Date.now();
    const minGap =
      key === 'chatPop' ? 420 : key === 'tick' ? 750 : key === 'stamp' ? 280 : 120;
    const prevAt = this.lastPlayedAt.get(key) || 0;
    if (now - prevAt < minGap) return;
    this.lastPlayedAt.set(key, now);

    const ctx = this.ensureContext();
    if (!ctx) return;

    const url = SOUND_FILES[key];
    const cached = this.bufferCache.get(`sfx:${key}`);

    // Fast path: decoded MP3 already cached
    if (cached instanceof AudioBuffer) {
      this.playBuffer(ctx, cached, this.sfxVolume);
      return;
    }

    // Fast path: already known missing -> play crisp Web Audio synth immediately
    if (cached === 'missing' || !url) {
      this.playSynthSfx(ctx, key, this.sfxVolume);
      return;
    }

    // First play: probe MP3 cleanly; if available play MP3, else seamless Web Audio fallback
    this.loadAudioBuffer(`sfx:${key}`, url).then((buf) => {
      if (this.isMuted) return;
      if (buf) {
        this.playBuffer(ctx, buf, this.sfxVolume);
      } else {
        this.playSynthSfx(ctx, key, this.sfxVolume);
      }
    });
  }

  playBuffer(ctx, buffer, volume) {
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(ctx.currentTime);
    } catch {
      // ignore playback error
    }
  }

  /* -------------------------------------------------------------------------
   * WEB AUDIO API SYNTHESIS FALLBACKS (Master scaled by sfxVolume ~ 0.55)
   * ------------------------------------------------------------------------- */
  tone(ctx, { freq = 440, endFreq = null, duration = 0.14, type = 'sine', gain = 0.22, delay = 0 }) {
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + Math.min(0.014, duration * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    } catch {
      // ignore
    }
  }

  noise(ctx, { duration = 0.09, gain = 0.16, delay = 0, filterType = 'lowpass', freq = 1200, endFreq = null, q = 1 }) {
    try {
      const now = ctx.currentTime + delay;
      const sampleLen = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, sampleLen, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleLen; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleLen);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.setValueAtTime(q, now);
      if (endFreq !== null) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      const g = ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, gain), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    } catch {
      // ignore
    }
  }

  playSynthSfx(ctx, key, vol) {
    // Keep peak gains comfortable relative to vol (0.55 default)
    const v = (mult) => Math.min(0.85, mult * vol);

    switch (key) {
      case 'stamp':
        // 1. Heavy corporate rubber stamp slam (low thud + paper slap)
        this.noise(ctx, { duration: 0.11, gain: v(0.32), filterType: 'lowpass', freq: 820 });
        this.tone(ctx, { freq: 165, endFreq: 44, duration: 0.24, type: 'sawtooth', gain: v(0.28) });
        this.tone(ctx, { freq: 115, endFreq: 38, duration: 0.28, type: 'triangle', gain: v(0.34), delay: 0.01 });
        break;

      case 'emailBlast':
        // 2. Corporate Slack / HRD email inbox ding-pop
        this.tone(ctx, { freq: 587.3, duration: 0.11, type: 'sine', gain: v(0.2), delay: 0 });
        this.tone(ctx, { freq: 880, duration: 0.14, type: 'sine', gain: v(0.22), delay: 0.08 });
        this.tone(ctx, { freq: 1174.6, duration: 0.24, type: 'triangle', gain: v(0.18), delay: 0.16 });
        break;

      case 'ccBos':
        // 3. Sharp executive alert ping
        this.tone(ctx, { freq: 987.8, duration: 0.085, type: 'triangle', gain: v(0.26), delay: 0 });
        this.tone(ctx, { freq: 1318.5, duration: 0.09, type: 'triangle', gain: v(0.28), delay: 0.08 });
        this.tone(ctx, { freq: 1568, duration: 0.18, type: 'sine', gain: v(0.24), delay: 0.16 });
        break;

      case 'roleReveal':
        // 4. Office access card swipe whoosh + biometric access chime
        this.noise(ctx, {
          duration: 0.16,
          gain: v(0.24),
          filterType: 'bandpass',
          freq: 700,
          endFreq: 2900,
          q: 2.2,
          delay: 0,
        });
        this.tone(ctx, { freq: 523.25, duration: 0.12, type: 'sine', gain: v(0.2), delay: 0.13 });
        this.tone(ctx, { freq: 783.99, duration: 0.22, type: 'triangle', gain: v(0.22), delay: 0.22 });
        break;

      case 'tick': {
        // 5. Soft alternating office clock tick-tock (last 10 seconds)
        this.tickParity = !this.tickParity;
        const f = this.tickParity ? 980 : 790;
        this.noise(ctx, { duration: 0.025, gain: v(0.1), filterType: 'bandpass', freq: 2200, q: 3 });
        this.tone(ctx, { freq: f, endFreq: f * 0.72, duration: 0.045, type: 'sine', gain: v(0.12) });
        break;
      }

      case 'eventAlert':
        // 6. Dramatic digital glitch / emergency office alert
        this.tone(ctx, { freq: 620, endFreq: 410, duration: 0.07, type: 'sawtooth', gain: v(0.18), delay: 0 });
        this.tone(ctx, { freq: 860, endFreq: 310, duration: 0.08, type: 'square', gain: v(0.14), delay: 0.08 });
        this.noise(ctx, { duration: 0.12, gain: v(0.18), filterType: 'bandpass', freq: 1800, endFreq: 450, delay: 0.14 });
        this.tone(ctx, { freq: 440, endFreq: 220, duration: 0.28, type: 'sawtooth', gain: v(0.16), delay: 0.18 });
        break;

      case 'chatPop':
        // 7. Ultra-subtle wooden message pop
        this.tone(ctx, { freq: 520, endFreq: 740, duration: 0.055, type: 'sine', gain: v(0.11) });
        break;

      case 'winJujur':
        // 8a. Bright celebratory victory chime (Kubu Jujur)
        this.tone(ctx, { freq: 523.25, duration: 0.14, type: 'triangle', gain: v(0.22), delay: 0 });
        this.tone(ctx, { freq: 659.25, duration: 0.14, type: 'triangle', gain: v(0.23), delay: 0.1 });
        this.tone(ctx, { freq: 783.99, duration: 0.16, type: 'triangle', gain: v(0.24), delay: 0.2 });
        this.tone(ctx, { freq: 1046.5, duration: 0.42, type: 'triangle', gain: v(0.26), delay: 0.31 });
        this.tone(ctx, { freq: 783.99, duration: 0.38, type: 'sine', gain: v(0.16), delay: 0.31 });
        break;

      case 'winSabotase':
        // 8b. Dark ominous corporate takeover chord (Kubu Sabotase)
        this.tone(ctx, { freq: 293.66, duration: 0.24, type: 'sawtooth', gain: v(0.15), delay: 0 });
        this.tone(ctx, { freq: 277.18, duration: 0.24, type: 'sawtooth', gain: v(0.15), delay: 0.2 });
        this.tone(ctx, { freq: 220, endFreq: 196, duration: 0.58, type: 'sawtooth', gain: v(0.17), delay: 0.4 });
        this.tone(ctx, { freq: 110, duration: 0.65, type: 'triangle', gain: v(0.28), delay: 0.4 });
        this.tone(ctx, { freq: 155.56, duration: 0.55, type: 'sine', gain: v(0.18), delay: 0.42 });
        break;

      case 'winPesangon':
        // 8c. Classic Cash Register "Cha-Ching!" (Incar Pesangon Solo Win!)
        this.noise(ctx, { duration: 0.07, gain: v(0.26), filterType: 'bandpass', freq: 1400, q: 1.5, delay: 0 });
        this.tone(ctx, { freq: 380, endFreq: 210, duration: 0.06, type: 'square', gain: v(0.15), delay: 0.02 });
        this.tone(ctx, { freq: 1318.5, duration: 0.48, type: 'sine', gain: v(0.25), delay: 0.09 });
        this.tone(ctx, { freq: 1975.5, duration: 0.55, type: 'sine', gain: v(0.22), delay: 0.095 });
        this.tone(ctx, { freq: 2637, duration: 0.42, type: 'triangle', gain: v(0.16), delay: 0.14 });
        this.tone(ctx, { freq: 3136, duration: 0.32, type: 'sine', gain: v(0.12), delay: 0.2 });
        break;

      case 'join':
        this.tone(ctx, { freq: 587.3, duration: 0.09, type: 'sine', gain: v(0.16), delay: 0 });
        this.tone(ctx, { freq: 880, duration: 0.14, type: 'sine', gain: v(0.18), delay: 0.08 });
        break;

      case 'vote':
        this.noise(ctx, { duration: 0.04, gain: v(0.16), filterType: 'lowpass', freq: 900 });
        this.tone(ctx, { freq: 420, endFreq: 250, duration: 0.09, type: 'triangle', gain: v(0.2) });
        break;

      case 'action':
        this.tone(ctx, { freq: 660, duration: 0.07, type: 'triangle', gain: v(0.18), delay: 0 });
        this.tone(ctx, { freq: 990, duration: 0.1, type: 'sine', gain: v(0.17), delay: 0.06 });
        break;

      case 'itLog':
        this.tone(ctx, { freq: 880, duration: 0.06, type: 'square', gain: v(0.11), delay: 0 });
        this.tone(ctx, { freq: 1174.6, duration: 0.06, type: 'square', gain: v(0.11), delay: 0.07 });
        this.tone(ctx, { freq: 1568, duration: 0.14, type: 'sine', gain: v(0.18), delay: 0.14 });
        break;

      case 'sticky':
        this.noise(ctx, { duration: 0.05, gain: v(0.12), filterType: 'highpass', freq: 1800 });
        this.tone(ctx, { freq: 720, duration: 0.05, type: 'sine', gain: v(0.11), delay: 0.02 });
        break;

      case 'dayBell':
        this.tone(ctx, { freq: 659.25, duration: 0.14, type: 'triangle', gain: v(0.18), delay: 0 });
        this.tone(ctx, { freq: 880, duration: 0.24, type: 'sine', gain: v(0.19), delay: 0.1 });
        break;

      case 'reaction':
        // Bright playful Zoom-style reaction pop
        this.tone(ctx, { freq: 640, endFreq: 980, duration: 0.08, type: 'sine', gain: v(0.13) });
        break;

      case 'suratKaleng':
        // Mysterious confidential envelope rustle + stealth chime
        this.noise(ctx, { duration: 0.12, gain: v(0.18), filterType: 'bandpass', freq: 1600, q: 1.8 });
        this.tone(ctx, { freq: 440, duration: 0.14, type: 'triangle', gain: v(0.17), delay: 0.06 });
        this.tone(ctx, { freq: 392, duration: 0.24, type: 'sine', gain: v(0.19), delay: 0.16 });
        break;

      case 'lastWords':
        // Dramatic letter drop + solemn chord
        this.noise(ctx, { duration: 0.09, gain: v(0.16), filterType: 'lowpass', freq: 1100 });
        this.tone(ctx, { freq: 329.6, duration: 0.22, type: 'triangle', gain: v(0.18), delay: 0.04 });
        this.tone(ctx, { freq: 261.6, duration: 0.34, type: 'sine', gain: v(0.2), delay: 0.14 });
        break;

      case 'nepoSaved':
        // Comedic record-scratch + royal commissioner brass fanfare!
        this.noise(ctx, { duration: 0.08, gain: v(0.22), filterType: 'bandpass', freq: 2100, endFreq: 550, q: 2.5 });
        this.tone(ctx, { freq: 523.25, duration: 0.12, type: 'sawtooth', gain: v(0.15), delay: 0.09 });
        this.tone(ctx, { freq: 659.25, duration: 0.12, type: 'sawtooth', gain: v(0.15), delay: 0.2 });
        this.tone(ctx, { freq: 783.99, duration: 0.14, type: 'sawtooth', gain: v(0.16), delay: 0.31 });
        this.tone(ctx, { freq: 1046.5, duration: 0.38, type: 'triangle', gain: v(0.24), delay: 0.43 });
        break;

      default:
        break;
    }
  }

  /* -------------------------------------------------------------------------
   * DYNAMIC AMBIENCE / BGM (0.12 - 0.15 subtle volume, clean crossfade, zero overlap)
   * ------------------------------------------------------------------------- */
  effectiveBgmGain() {
    if (this.isMuted || this.isBgmMuted) return 0.0001;
    return Math.max(0.0001, this.bgmVolume);
  }

  syncBgmGain() {
    if (!this.activeBgm || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.activeBgm.gainNode.gain.cancelScheduledValues(now);
      this.activeBgm.gainNode.gain.setValueAtTime(
        Math.max(0.0001, this.activeBgm.gainNode.gain.value),
        now
      );
      this.activeBgm.gainNode.gain.linearRampToValueAtTime(this.effectiveBgmGain(), now + 0.35);
    } catch {
      // ignore
    }
  }

  setBgm(track) {
    // track: null | 'night' | 'day'
    if (this.desiredBgm === track) {
      if (!track && this.activeBgm) {
        this.stopActiveBgm(500);
      }
      return;
    }
    this.desiredBgm = track;
    this.notify();

    if (!track) {
      this.stopActiveBgm(600);
      return;
    }

    // If AudioContext not unlocked yet, wait until first user interaction
    if (!this.unlocked && (!this.ctx || this.ctx.state === 'suspended')) {
      return;
    }

    this.applyBgm(track);
  }

  stopActiveBgm(fadeMs = 600) {
    this.bgmTransitionId += 1;
    const prev = this.activeBgm;
    this.activeBgm = null;
    if (!prev) return;

    const ctx = this.ctx;
    if (ctx) {
      try {
        const now = ctx.currentTime;
        prev.gainNode.gain.cancelScheduledValues(now);
        prev.gainNode.gain.setValueAtTime(Math.max(0.0001, prev.gainNode.gain.value), now);
        prev.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeMs / 1000);
      } catch {
        // ignore
      }
    }

    setTimeout(() => {
      try {
        prev.stopFn();
      } catch {
        // ignore
      }
    }, fadeMs + 60);
  }

  async applyBgm(track) {
    const myId = ++this.bgmTransitionId;

    // Fade out any previously playing track first so two tracks NEVER overlap
    if (this.activeBgm) {
      const old = this.activeBgm;
      this.activeBgm = null;
      const ctx = this.ctx;
      if (ctx) {
        try {
          const now = ctx.currentTime;
          old.gainNode.gain.cancelScheduledValues(now);
          old.gainNode.gain.setValueAtTime(Math.max(0.0001, old.gainNode.gain.value), now);
          old.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.65);
        } catch {
          // ignore
        }
      }
      setTimeout(() => {
        try {
          old.stopFn();
        } catch {
          // ignore
        }
      }, 720);
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    // Try MP3 file first (/sounds/bgm-night.mp3 or /sounds/bgm-day.mp3)
    const url = BGM_FILES[track];
    const buf = await this.loadAudioBuffer(`bgm:${track}`, url);

    // Abort if phase changed while loading!
    if (myId !== this.bgmTransitionId || this.desiredBgm !== track) return;

    if (buf) {
      this.startBufferBgm(ctx, track, buf);
      return;
    }

    // Fallback: Night gets gentle empty-office rain + low drone; Day stays peacefully quiet until bgm-day.mp3 is added
    if (track === 'night') {
      this.startSynthNightAmbience(ctx, track);
    }
  }

  startBufferBgm(ctx, track, buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gainNode = ctx.createGain();
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(this.effectiveBgmGain(), now + 1.4);

    src.connect(gainNode);
    gainNode.connect(ctx.destination);
    src.start(now);

    this.activeBgm = {
      track,
      gainNode,
      stopFn: () => {
        src.stop();
        src.disconnect();
        gainNode.disconnect();
      },
    };
  }

  startSynthNightAmbience(ctx, track) {
    const masterGain = ctx.createGain();
    const now = ctx.currentTime;
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(this.effectiveBgmGain(), now + 1.6);
    masterGain.connect(ctx.destination);

    // 1. Soft looped rain / quiet office AC pink-ish noise
    const noiseLen = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < noiseLen; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      ch[i] = (b0 + b1 + b2 + white * 0.02) * 0.4;
    }
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.setValueAtTime(480, now);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.55, now);

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start(now);

    // 2. Subtle dark low overtime drone (A1 55Hz + E2 82.4Hz whisper-soft sine)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(55, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(82.41, now);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.32, now);

    osc1.connect(droneGain);
    osc2.connect(droneGain);
    droneGain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);

    this.activeBgm = {
      track,
      gainNode: masterGain,
      stopFn: () => {
        rainSrc.stop();
        osc1.stop();
        osc2.stop();
        rainSrc.disconnect();
        osc1.disconnect();
        osc2.disconnect();
        masterGain.disconnect();
      },
    };
  }
}

export const soundManager = new SoundManager();
export default soundManager;
