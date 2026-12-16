let audioCtx = null;
let lastChatSoundAt = 0;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone({
  freq = 440,
  endFreq = null,
  duration = 0.14,
  type = 'sine',
  gain = 0.08,
  delay = 0,
}) {
  const ctx = getCtx();
  if (!ctx) return;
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
    g.gain.exponentialRampToValueAtTime(gain, now + Math.min(0.015, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  } catch {
    // ignore browser autoplay errors
  }
}

function noiseBurst({ duration = 0.08, gain = 0.06, delay = 0, cutoff = 1200 }) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore audio errors
  }
}

export function playSound(kind, muted) {
  if (muted) return;

  switch (kind) {
    case 'join':
      // Crisp door-chime when employee enters room
      tone({ freq: 587, duration: 0.09, type: 'sine', gain: 0.06, delay: 0 });
      tone({ freq: 880, duration: 0.14, type: 'sine', gain: 0.065, delay: 0.08 });
      break;

    case 'chat': {
      // Soft Slack-style message pop (throttled so bot bursts feel pleasant)
      const now = Date.now();
      if (now - lastChatSoundAt < 450) return;
      lastChatSoundAt = now;
      tone({ freq: 520, endFreq: 680, duration: 0.065, type: 'sine', gain: 0.045, delay: 0 });
      break;
    }

    case 'roleReveal':
      // Dramatic corporate dossier reveal chord
      noiseBurst({ duration: 0.1, gain: 0.05, cutoff: 1800 });
      tone({ freq: 330, duration: 0.18, type: 'triangle', gain: 0.07, delay: 0.03 });
      tone({ freq: 440, duration: 0.22, type: 'triangle', gain: 0.075, delay: 0.12 });
      tone({ freq: 659, duration: 0.34, type: 'sine', gain: 0.08, delay: 0.22 });
      break;

    case 'night':
      // Office lights shutting down (descending low hum)
      tone({ freq: 349, endFreq: 261, duration: 0.25, type: 'sine', gain: 0.07, delay: 0 });
      tone({ freq: 246, endFreq: 164, duration: 0.42, type: 'triangle', gain: 0.075, delay: 0.18 });
      break;

    case 'action':
      // Clean mechanical confirmation click + chirp
      tone({ freq: 660, duration: 0.07, type: 'triangle', gain: 0.065, delay: 0 });
      tone({ freq: 990, duration: 0.1, type: 'sine', gain: 0.06, delay: 0.06 });
      break;

    case 'itLog':
      // Server terminal log scan beeps
      tone({ freq: 880, duration: 0.06, type: 'square', gain: 0.04, delay: 0 });
      tone({ freq: 1174, duration: 0.06, type: 'square', gain: 0.04, delay: 0.07 });
      tone({ freq: 1568, duration: 0.13, type: 'sine', gain: 0.06, delay: 0.14 });
      break;

    case 'email':
      // Corporate HRD Email Blast inbox chime
      tone({ freq: 523, duration: 0.11, type: 'sine', gain: 0.075, delay: 0 });
      tone({ freq: 659, duration: 0.11, type: 'sine', gain: 0.075, delay: 0.09 });
      tone({ freq: 784, duration: 0.14, type: 'sine', gain: 0.08, delay: 0.18 });
      tone({ freq: 1046, duration: 0.22, type: 'triangle', gain: 0.07, delay: 0.28 });
      break;

    case 'day':
      // Bright meeting bell for Rapat Evaluasi
      tone({ freq: 659, duration: 0.14, type: 'triangle', gain: 0.075, delay: 0 });
      tone({ freq: 880, duration: 0.26, type: 'sine', gain: 0.08, delay: 0.11 });
      break;

    case 'cc':
      // Urgent CC ke Bos double-alert notification
      tone({ freq: 880, duration: 0.09, type: 'triangle', gain: 0.095, delay: 0 });
      tone({ freq: 1174, duration: 0.09, type: 'triangle', gain: 0.095, delay: 0.09 });
      tone({ freq: 1318, duration: 0.15, type: 'sawtooth', gain: 0.055, delay: 0.18 });
      break;

    case 'vote':
      // Crisp gavel tap / ballot drop
      noiseBurst({ duration: 0.04, gain: 0.06, cutoff: 900 });
      tone({ freq: 420, endFreq: 260, duration: 0.09, type: 'triangle', gain: 0.075, delay: 0 });
      break;

    case 'sticky':
      // Subtle paper sticky-note tap
      noiseBurst({ duration: 0.05, gain: 0.045, cutoff: 2200 });
      tone({ freq: 740, duration: 0.05, type: 'sine', gain: 0.04, delay: 0.02 });
      break;

    case 'tick':
      // Subtle last-5-seconds countdown tick
      tone({ freq: 920, duration: 0.04, type: 'sine', gain: 0.045, delay: 0 });
      break;

    case 'stamp':
      // Heavy dramatic DI-SP3 / RESIGN rubber stamp slam!
      noiseBurst({ duration: 0.11, gain: 0.12, cutoff: 750 });
      tone({ freq: 170, endFreq: 55, duration: 0.22, type: 'sawtooth', gain: 0.11, delay: 0 });
      tone({ freq: 110, endFreq: 48, duration: 0.24, type: 'triangle', gain: 0.1, delay: 0.02 });
      break;

    case 'win':
      // Celebratory victory fanfare
      tone({ freq: 523, duration: 0.12, type: 'triangle', gain: 0.085, delay: 0 });
      tone({ freq: 659, duration: 0.12, type: 'triangle', gain: 0.085, delay: 0.11 });
      tone({ freq: 784, duration: 0.14, type: 'triangle', gain: 0.09, delay: 0.22 });
      tone({ freq: 1046, duration: 0.36, type: 'triangle', gain: 0.095, delay: 0.34 });
      tone({ freq: 784, duration: 0.32, type: 'sine', gain: 0.06, delay: 0.34 });
      break;

    case 'lose':
      // Suspenseful corporate defeat chord
      tone({ freq: 392, duration: 0.2, type: 'sawtooth', gain: 0.05, delay: 0 });
      tone({ freq: 349, duration: 0.22, type: 'sawtooth', gain: 0.05, delay: 0.18 });
      tone({ freq: 311, duration: 0.38, type: 'triangle', gain: 0.08, delay: 0.36 });
      tone({ freq: 207, duration: 0.45, type: 'sine', gain: 0.08, delay: 0.36 });
      break;

    default:
      break;
  }
}
