// Ashen Vale — tiny synthesized sounds. No audio files: every blip is an oscillator.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ensure();
}

export function setMuted(m) {
  muted = m;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol = 0.1, lowpass = 1200) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  chop() { noiseBurst(0.09, 0.16, 900); tone(140, 0.08, 'triangle', 0.1, 70); },
  pickup() { tone(660, 0.09, 'sine', 0.1, 990); },
  craft() { tone(440, 0.1, 'triangle', 0.1); setTimeout(() => tone(660, 0.12, 'triangle', 0.1), 90); },
  swing() { noiseBurst(0.12, 0.07, 2400); },
  hit() { tone(180, 0.12, 'square', 0.1, 90); noiseBurst(0.08, 0.12, 700); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.09, 110); },
  eat() { tone(520, 0.08, 'sine', 0.1); setTimeout(() => tone(620, 0.1, 'sine', 0.1), 110); },
  fire() { noiseBurst(0.4, 0.05, 500); tone(90, 0.4, 'sine', 0.06, 60); },
  howl() { tone(520, 0.7, 'sine', 0.05, 780); setTimeout(() => tone(780, 0.5, 'sine', 0.04, 520), 350); },
  dawn() { tone(392, 0.3, 'triangle', 0.08); setTimeout(() => tone(523, 0.35, 'triangle', 0.08), 220); },
  death() { tone(330, 0.5, 'sawtooth', 0.08, 55); },
};
