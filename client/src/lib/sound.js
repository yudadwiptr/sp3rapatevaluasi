let audioCtx = null;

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

function beep({ freq = 440, duration = 0.14, type = 'sine', gain = 0.08, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore audio errors
  }
}

export function playSound(kind, muted) {
  if (muted) return;
  if (kind === 'cc') {
    // Urgent Slack/HRD ping
    beep({ freq: 880, duration: 0.1, type: 'triangle', gain: 0.09, delay: 0 });
    beep({ freq: 1174, duration: 0.14, type: 'triangle', gain: 0.09, delay: 0.09 });
  } else if (kind === 'email') {
    beep({ freq: 523, duration: 0.12, type: 'sine', gain: 0.08, delay: 0 });
    beep({ freq: 659, duration: 0.12, type: 'sine', gain: 0.08, delay: 0.1 });
    beep({ freq: 784, duration: 0.2, type: 'sine', gain: 0.08, delay: 0.2 });
  } else if (kind === 'night') {
    beep({ freq: 293, duration: 0.22, type: 'sine', gain: 0.07, delay: 0 });
    beep({ freq: 220, duration: 0.35, type: 'sine', gain: 0.07, delay: 0.18 });
  } else if (kind === 'stamp') {
    beep({ freq: 140, duration: 0.18, type: 'sawtooth', gain: 0.1, delay: 0 });
  } else if (kind === 'win') {
    beep({ freq: 523, duration: 0.12, type: 'triangle', gain: 0.09, delay: 0 });
    beep({ freq: 659, duration: 0.12, type: 'triangle', gain: 0.09, delay: 0.11 });
    beep({ freq: 784, duration: 0.14, type: 'triangle', gain: 0.09, delay: 0.22 });
    beep({ freq: 1046, duration: 0.3, type: 'triangle', gain: 0.1, delay: 0.34 });
  }
}
