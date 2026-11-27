// Procedural WebAudio sounds — no audio files, everything is synthesised.
// The context is created on the first user gesture (browsers block it before that).
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, lowpass = 1200) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // The turkey's gobble: two quick descending clucks.
    gobble() {
      tone(520, 0.09, 'square', 0.16, 0, 300);
      tone(430, 0.11, 'square', 0.16, 0.1, 240);
    },
    pickup() {
      tone(880, 0.1, 'sine', 0.2, 0, 1320);
      tone(1320, 0.14, 'sine', 0.14, 0.07);
    },
    feather() {
      tone(660, 0.1, 'sine', 0.2, 0, 990);
      tone(990, 0.1, 'sine', 0.2, 0.09, 1320);
      tone(1320, 0.18, 'sine', 0.18, 0.18);
    },
    alert() {
      tone(220, 0.16, 'sawtooth', 0.2, 0, 440);
      tone(330, 0.16, 'sawtooth', 0.16, 0.14, 520);
    },
    spotted() {
      tone(180, 0.3, 'sawtooth', 0.26, 0, 720);
      noise(0.2, 0.12, 0, 900);
    },
    caught() {
      tone(160, 0.4, 'sawtooth', 0.3, 0, 60);
      noise(0.35, 0.22, 0, 500);
    },
    burn() {
      noise(0.4, 0.2, 0, 2400);
      tone(300, 0.25, 'sawtooth', 0.14, 0, 120);
    },
    levelClear() {
      tone(523, 0.12, 'sine', 0.2);
      tone(659, 0.12, 'sine', 0.2, 0.11);
      tone(784, 0.22, 'sine', 0.22, 0.22);
    },
    escaped() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, i * 0.13));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.18));
    },
    step() {
      noise(0.05, 0.05, 0, 700);
    },
  };
}
