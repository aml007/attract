let context = null;
let master = null;
let muted = false;
try {
  muted = localStorage.getItem('attract:muted') === '1';
} catch {
  // Storage can be blocked; sound simply starts on.
}

export function unlockAudio() {
  if (!context) {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) {
      return;
    }
    context = new Context();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
  }
  if (context.state !== 'running') {
    context.resume().catch(() => {});
  }
}

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  if (master) {
    master.gain.value = muted ? 0 : 0.5;
  }
  try {
    localStorage.setItem('attract:muted', muted ? '1' : '0');
  } catch {
    // The choice lasts for this visit only.
  }
}

function tone({ type = 'square', from, to = from, length = 0.1, gain = 0.15, at = 0 }) {
  if (!context || muted) {
    return;
  }
  const start = context.currentTime + at;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(envelope).connect(master);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

let noiseBuffer = null;
function noise({ length = 0.2, gain = 0.15, cutoff = 1200, at = 0 }) {
  if (!context || muted) {
    return;
  }
  if (!noiseBuffer) {
    noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  const start = context.currentTime + at;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = noiseBuffer;
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(envelope).connect(master);
  source.start(start);
  source.stop(start + length);
}

const SOUNDS = {
  coin() {
    tone({ type: 'triangle', from: 1480, to: 1400, length: 0.07, gain: 0.25 });
    tone({ type: 'triangle', from: 1975, to: 1900, length: 0.3, gain: 0.2, at: 0.07 });
    noise({ length: 0.08, gain: 0.12, cutoff: 5000, at: 0.32 });
  },
  step: () => tone({ type: 'triangle', from: 240, to: 180, length: 0.05, gain: 0.1 }),
  hop: () => tone({ type: 'square', from: 260, to: 520, length: 0.07, gain: 0.07 }),
  jump: () => tone({ type: 'square', from: 190, to: 560, length: 0.16, gain: 0.08 }),
  light: () => tone({ type: 'sine', from: 620, to: 700, length: 0.05, gain: 0.05 }),
  shot: () => tone({ type: 'triangle', from: 900, to: 220, length: 0.1, gain: 0.12 }),
  splash(step = 0) {
    noise({ length: 0.12, gain: 0.1, cutoff: 1800 });
    tone({ type: 'triangle', from: 300 * 1.12 ** Math.min(step, 12), length: 0.12, gain: 0.16 });
  },
  pick() {
    tone({ from: 520, length: 0.06, gain: 0.08 });
    tone({ from: 780, length: 0.1, gain: 0.08, at: 0.06 });
  },
  chime(step = 0) {
    const root = 392 * 1.122 ** Math.min(step, 9);
    [1, 1.25, 1.5, 2].forEach((ratio, i) =>
      tone({ type: 'triangle', from: root * ratio, length: 0.25, gain: 0.15, at: i * 0.055 }),
    );
  },
  warn: () => tone({ from: 330, to: 300, length: 0.12, gain: 0.05 }),
  bell() {
    [220, 331, 446, 603].forEach((from, i) => tone({ type: 'sine', from, length: 1.6 - i * 0.3, gain: 0.2 / (i + 1) }));
  },
  hurt() {
    tone({ type: 'sawtooth', from: 420, to: 60, length: 0.5, gain: 0.16 });
    noise({ length: 0.3, gain: 0.15, cutoff: 900 });
  },
  level: () =>
    [0, 4, 7, 12, 16].forEach((n, i) => tone({ from: 392 * 2 ** (n / 12), length: 0.16, gain: 0.08, at: i * 0.09 })),
  over: () =>
    [12, 8, 5, 0].forEach((n, i) =>
      tone({ type: 'triangle', from: 220 * 2 ** (n / 12), length: 0.32, gain: 0.2, at: i * 0.2 }),
    ),
};

export const play = (name, value) => SOUNDS[name]?.(value);
export const silent = () => {};

/** Two-voice loop in eighth notes. Notes are MIDI numbers; 0 is a rest. */
export function createMusic({ bpm, lead, bass, wave = 'square' }) {
  let timer = null;
  let next = 0;
  let step = 0;
  const pitch = (note) => 440 * 2 ** ((note - 69) / 12);
  const schedule = () => {
    if (!context) {
      return;
    }
    if (next < context.currentTime) {
      next = context.currentTime + 0.05;
    }
    while (next < context.currentTime + 0.25) {
      const at = next - context.currentTime;
      const high = lead[step % lead.length];
      const low = bass[step % bass.length];
      if (high) {
        tone({ type: wave, from: pitch(high), length: 0.18, gain: 0.035, at });
      }
      if (low) {
        tone({ type: 'triangle', from: pitch(low), length: 0.2, gain: 0.11, at });
      }
      step++;
      next += 30 / bpm;
    }
  };
  return {
    start() {
      if (!timer) {
        next = 0;
        timer = setInterval(schedule, 90);
      }
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
    rewind: () => (step = 0),
  };
}
