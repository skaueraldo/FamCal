const MUTE_KEY = "ripple.muted";

let ctx = null;
let master, musicBus, sfxBus;
let muted = false;
let current = null;
let intensity = 0;

try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch {}

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function impulse(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(ctx.destination);
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(3);
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  reverb.connect(wet).connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0.55;
  musicBus.connect(master);
  musicBus.connect(reverb);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.6;
  sfxBus.connect(master);
  sfxBus.connect(reverb);
  return ctx;
}

function tone(bus, { freq, start, type = "sine", gain = 0.1, attack = 0.01, release = 0.5, filter, detune = 0, slideTo }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + attack + release);
  o.detune.value = detune;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(gain, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  let out = o;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filter;
    o.connect(f);
    out = f;
  }
  out.connect(g).connect(bus);
  o.start(start);
  o.stop(start + attack + release + 0.1);
}

function noise(bus, { start, dur = 0.15, gain = 0.05, band = 1800, q = 0.8 }) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = band;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(bus);
  src.start(start);
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function pulse(bus, t, kind) {
  if (kind === "kick") {
    tone(bus, { freq: 118, slideTo: 46, start: t, type: "sine", gain: 0.16, attack: 0.002, release: 0.14 });
  } else if (kind === "hat") {
    noise(bus, { start: t, dur: 0.035, gain: 0.028, band: 6200, q: 0.7 });
  } else {
    noise(bus, { start: t, dur: 0.08, gain: 0.045, band: 1600, q: 0.7 });
    tone(bus, { freq: 190, slideTo: 110, start: t, type: "triangle", gain: 0.04, attack: 0.002, release: 0.08 });
  }
}

function playChord(bus, t, notes, gain, release) {
  notes.forEach((m, k) => tone(bus, {
    freq: mtof(m), start: t + k * 0.02, type: "triangle", gain, attack: 0.04, release, detune: k % 2 ? 5 : -5, filter: 1800,
  }));
}

// Each theme moves through sections, so the same mission does not sit on one loop.
const themes = {
  bureau: {
    beat: 0.52,
    step(bus, t, i) {
      const songs = [
        [[60, 64, 67], [57, 60, 64], [65, 69, 72], [62, 65, 69]],
        [[53, 57, 60], [55, 58, 62], [48, 52, 55], [50, 53, 57]],
        [[67, 71, 74], [64, 67, 72], [69, 72, 76], [65, 69, 72]],
        [[60, 64, 67, 71], [57, 60, 64, 69], [62, 65, 69], [59, 62, 67]],
      ];
      const section = Math.floor(i / 16) % songs.length;
      const chords = songs[section];
      const pos = i % 8;
      const chord = chords[Math.floor(i / 8) % chords.length];
      if (pos === 0) playChord(bus, t, chord, 0.03, 2.2);
      if (pos % 2 === 0) pulse(bus, t, "kick");
      else pulse(bus, t, "hat");
      const bass = chord[0] - 12;
      if (pos === 0 || pos === 3 || pos === 5) tone(bus, { freq: mtof(bass), start: t, type: "triangle", gain: 0.07, attack: 0.01, release: 0.42, filter: 500 });
      const melody = [chord[2] + 12, chord[1] + 12, chord[2] + 12, chord[0] + 24, chord[1] + 12, chord[2] + 12, chord[3] ? chord[3] + 12 : chord[2] + 12, chord[0] + 12];
      if (section !== 1 || pos % 2 === 0) tone(bus, { freq: mtof(melody[pos]), start: t, type: "sine", gain: 0.035, attack: 0.01, release: section === 2 ? 0.7 : 0.38, filter: 2800 });
    },
  },

  road: {
    beat: 0.46,
    step(bus, t, i) {
      const songs = [
        [[50, 57, 60, 65], [48, 55, 60, 64], [53, 57, 60, 65], [46, 53, 58, 62]],
        [[55, 59, 62], [53, 57, 60], [50, 57, 62], [48, 55, 60]],
        [[60, 64, 67], [62, 65, 69], [57, 60, 64], [55, 59, 62]],
      ];
      const section = Math.floor(i / 16) % songs.length;
      const chord = songs[section][Math.floor(i / 4) % songs[section].length];
      const pos = i % 8;
      if (pos === 0) playChord(bus, t, chord, 0.028, 1.6);
      if (pos % 2 === 0) pulse(bus, t, "kick");
      if (pos % 2 === 1) pulse(bus, t, "hat");
      if (pos === 4) pulse(bus, t, "snare");
      const walk = [0, 0, 7, 0, 3, 0, 7, 5];
      tone(bus, { freq: mtof(chord[0] - 12 + (section === 1 ? walk[pos] : 0)), start: t, type: "triangle", gain: 0.06, attack: 0.008, release: 0.28, filter: 420 });
      if (pos === 2 || pos === 6 || section === 2) tone(bus, { freq: mtof(chord[pos % chord.length] + 12), start: t, type: "sine", gain: 0.03, attack: 0.01, release: 0.32 });
    },
  },

  suffrage: {
    beat: 0.34,
    step(bus, t, i) {
      const songs = [
        [[53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [46, 53, 58, 62]],
        [[55, 60, 64, 67], [53, 57, 60, 65], [50, 55, 60, 65], [48, 53, 58, 62]],
        [[60, 64, 67, 72], [57, 60, 64, 69], [55, 59, 62, 67], [53, 57, 60, 65]],
        [[46, 53, 58, 65], [48, 55, 60, 67], [50, 57, 62, 69], [45, 52, 57, 64]],
      ];
      const section = Math.floor(i / 32) % songs.length;
      const chords = songs[section];
      const c = chords[Math.floor(i / 8) % chords.length];
      const pos = i % 8;
      const pattern = section === 2 ? [2, 1, 3, 0, 2, 3, 1, 0] : [0, 1, 2, 3, 2, 1, 2, 3];
      const m = c[pattern[pos] % c.length] + (section === 3 ? 0 : 12);
      tone(bus, { freq: mtof(m), start: t, type: "triangle", gain: pos === 0 ? 0.07 : 0.042, attack: 0.005, release: 0.55, filter: 2600 });
      if (pos === 0 || pos === 4) {
        pulse(bus, t, "kick");
        tone(bus, { freq: mtof(c[0] - 12), start: t, gain: 0.09, attack: 0.01, release: 0.9, filter: 500 });
      } else if (pos % 2 === 1) pulse(bus, t, "hat");
      if (pos === 0) playChord(bus, t, c, 0.016, 2.1);
      if (pos === 6 && section % 2 === 1) tone(bus, { freq: mtof(c[c.length - 1] + 12), start: t, type: "sine", gain: 0.028, release: 0.9 });
    },
  },

  klan: {
    beat: 0.62,
    drone(bus, t) {
      const nodes = [];
      [38, 50, 51].forEach((m, k) => {
        const o = ctx.createOscillator();
        o.type = k === 2 ? "sine" : "sawtooth";
        o.frequency.value = mtof(m);
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 260;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(k === 2 ? 0.012 : 0.035, t + 3);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.07 + k * 0.03;
        const lg = ctx.createGain();
        lg.gain.value = 120;
        lfo.connect(lg).connect(f.frequency);
        o.connect(f).connect(g).connect(bus);
        o.start(t);
        lfo.start(t);
        nodes.push(o, lfo);
      });
      return nodes;
    },
    step(bus, t, i) {
      const section = Math.floor(i / 16) % 4;
      const lines = [
        [63, 62, 63, 58, 62, 63, 67, 63],
        [67, 65, 63, 62, 58, 62, 63, 58],
        [70, 67, 65, 63, 62, 63, 58, 55],
        [58, 62, 63, 67, 63, 62, 58, 55],
      ];
      if (i % 4 === 0) pulse(bus, t, "kick");
      if (i % 8 === 4) pulse(bus, t, "snare");
      if (i % 8 === 0) {
        const root = [38, 36, 41, 34][section];
        tone(bus, { freq: mtof(root), start: t, type: "triangle", gain: 0.1, attack: 0.005, release: 2.4, filter: 520 });
      }
      if (section > 0 && i % 2 === 0) {
        tone(bus, { freq: mtof(lines[section][(i / 2) % 8]), start: t, type: "sine", gain: 0.028, attack: 0.08, release: 1.1, filter: 1400 });
      }
      if (section === 0 && i % 8 === 5) tone(bus, { freq: mtof(pick([63, 67, 70])), start: t, type: "sine", gain: 0.02, attack: 0.2, release: 2.2 });
      if (intensity > 0 && i % 2 === 0) {
        tone(bus, { freq: 70, slideTo: 40, start: t, gain: 0.18, attack: 0.005, release: 0.16 });
        tone(bus, { freq: 62, slideTo: 38, start: t + 0.22, gain: 0.12, attack: 0.005, release: 0.16 });
      }
    },
  },

  lobby: {
    beat: 0.46,
    step(bus, t, i) {
      const section = Math.floor(i / 8) % 4;
      const brass = [
        [51, 58, 63, 70],
        [46, 53, 58, 65],
        [48, 55, 60, 67],
        [43, 50, 55, 62],
      ][section];
      const line = [70, 67, 65, 63, 70, 74, 72, 67, 65, 63, 62, 58, 63, 67, 70, 75][i % 16];
      if (i % 4 === 0) {
        tone(bus, { freq: 90, slideTo: 42, start: t, type: "sine", gain: 0.2, attack: 0.004, release: 0.42 });
        tone(bus, { freq: mtof(brass[0] - 12), start: t, type: "sawtooth", gain: 0.05, attack: 0.02, release: 0.9, filter: 420 });
        tone(bus, { freq: mtof(brass[1]), start: t, type: "sawtooth", gain: 0.028, attack: 0.03, release: 0.7, filter: 780 });
        tone(bus, { freq: mtof(brass[2]), start: t, type: "triangle", gain: 0.03, attack: 0.04, release: 0.8, filter: 1400 });
      }
      if (i % 8 === 4) pulse(bus, t, "snare");
      if (i % 2 === 0) {
        tone(bus, { freq: mtof(line + 12), start: t, type: "sawtooth", gain: section === 3 ? 0.04 : 0.026, attack: 0.03, release: 0.34, filter: 1600 });
      }
      if (i % 8 === 0) playChord(bus, t, brass, 0.016, 1.8);
    },
  },

  fire: {
    beat: 0.58,
    step(bus, t, i) {
      if (i % 4 === 0) tone(bus, { freq: 55, slideTo: 40, start: t, type: "sine", gain: 0.14, attack: 0.01, release: 0.5 });
      if (i % 8 === 4) pulse(bus, t, "snare");
      const n = [58, 60, 61, 58, 56, 53, 56, 58][i % 8];
      tone(bus, { freq: mtof(n), start: t, type: "triangle", gain: 0.03, attack: 0.08, release: 0.5, filter: 900 });
    },
  },

  chase: {
    beat: 0.28,
    step(bus, t, i) {
      if (i % 2 === 0) pulse(bus, t, "kick");
      if (i % 4 === 2) pulse(bus, t, "snare");
      const root = [40, 40, 45, 38][Math.floor(i / 8) % 4];
      if (i % 4 === 0) tone(bus, { freq: mtof(root), start: t, type: "sawtooth", gain: 0.05, attack: 0.005, release: 0.22, filter: 500 });
      tone(bus, { freq: mtof(root + 12 + (i % 3) * 2), start: t, type: "square", gain: 0.012, attack: 0.005, release: 0.12, filter: 1400 });
    },
  },

  fight: {
    beat: 0.32,
    step(bus, t, i) {
      if (i % 2 === 0) pulse(bus, t, "kick");
      if (i % 4 === 2) pulse(bus, t, "snare");
      if (i % 8 === 0) playChord(bus, t, [40, 47, 52], 0.02, 0.6);
      tone(bus, { freq: mtof(64 + (i % 5)), start: t, type: "sawtooth", gain: 0.02, attack: 0.01, release: 0.16, filter: 1200 });
    },
  },

  chamber: {
    beat: 0.7,
    step(bus, t, i) {
      const chord = [[60, 64, 67], [57, 60, 64], [55, 59, 62], [53, 57, 60]][Math.floor(i / 4) % 4];
      if (i % 4 === 0) playChord(bus, t, chord, 0.02, 2.2);
      if (i % 2 === 0) tone(bus, { freq: mtof(chord[i % 3] + 12), start: t, type: "sine", gain: 0.02, attack: 0.1, release: 0.8, filter: 1600 });
    },
  },

  kirk: {
    beat: 0.5,
    step(bus, t, i) {
      const n = [67, 65, 64, 62, 60, 62, 64, 67][i % 8];
      if (i % 4 === 0) tone(bus, { freq: mtof(43), start: t, type: "triangle", gain: 0.05, attack: 0.02, release: 0.8, filter: 500 });
      tone(bus, { freq: mtof(n), start: t, type: "sine", gain: 0.028, attack: 0.04, release: 0.4, filter: 1800 });
      if (i % 8 === 6) pulse(bus, t, "hat");
    },
  },

  charge: {
    beat: 0.34,
    step(bus, t, i) {
      if (i % 4 === 0) pulse(bus, t, "kick");
      if (i % 4 === 2) pulse(bus, t, "snare");
      const root = [39, 41, 46, 34][Math.floor(i / 8) % 4];
      if (i % 4 === 0) tone(bus, { freq: mtof(root), start: t, type: "sawtooth", gain: 0.045, attack: 0.01, release: 0.4, filter: 480 });
      if (i % 2 === 0) tone(bus, { freq: mtof(root + 19), start: t, type: "triangle", gain: 0.02, attack: 0.02, release: 0.22, filter: 1400 });
    },
  },

  riot: {
    beat: 0.3,
    step(bus, t, i) {
      if (i % 2 === 0) pulse(bus, t, i % 4 === 0 ? "kick" : "snare");
      const n = [63, 65, 68, 63, 61, 58, 61, 63][i % 8];
      tone(bus, { freq: mtof(n), start: t, type: "sawtooth", gain: 0.022, attack: 0.01, release: 0.18, filter: 1100 });
      if (i % 8 === 0) tone(bus, { freq: 70, slideTo: 40, start: t, gain: 0.08, attack: 0.005, release: 0.2 });
    },
  },

  boss: {
    beat: 0.42,
    step(bus, t, i) {
      if (i % 2 === 0) pulse(bus, t, "kick");
      if (i % 4 === 2) pulse(bus, t, "snare");
      const low = [36, 36, 41, 34][Math.floor(i / 4) % 4];
      tone(bus, { freq: mtof(low), start: t, type: "sawtooth", gain: 0.05, attack: 0.01, release: 0.36, filter: 360 });
      if (i % 2 === 0) tone(bus, { freq: mtof(low + 24), start: t, type: "square", gain: 0.016, attack: 0.02, release: 0.28, filter: 900 });
    },
  },
};

function stopCurrent(fade = 1.5) {
  if (!current) return;
  const { gain, timer, nodes } = current;
  clearInterval(timer);
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(0.0001, t + fade);
  nodes.forEach((n) => { try { n.stop(t + fade + 0.1); } catch {} });
  setTimeout(() => gain.disconnect(), (fade + 0.3) * 1000);
  current = null;
}

export function unlock() {
  if (!ensure()) return;
  if (ctx.state === "suspended") ctx.resume();
}

export function music(name) {
  if (!ensure()) return;
  if (current && current.name === name) return;
  stopCurrent();
  const theme = themes[name];
  if (!theme) return;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
  gain.connect(musicBus);
  const nodes = theme.drone ? theme.drone(gain, ctx.currentTime) : [];
  let next = ctx.currentTime + 0.1;
  let i = 0;
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.4) {
      theme.step(gain, next, i++);
      next += theme.beat;
    }
  }, 100);
  current = { name, gain, timer, nodes };
}

export function setIntensity(v) {
  intensity = v;
}

let crowdTimer = null;
let crowdGain = null;
let crowdLevel = 0;

export function crowdAmount(dist, inside) {
  if (inside) return 0;
  const near = 6;
  const far = 52;
  if (dist >= far) return 0;
  const u = Math.min(1, Math.max(0, (far - dist) / (far - near)));
  return u * u;
}

export function crowdActive() {
  return !!crowdTimer;
}

export function crowd(on) {
  if (!on) {
    if (crowdTimer) clearInterval(crowdTimer);
    crowdTimer = null;
    crowdLevel = 0;
    if (crowdGain && ctx) {
      const t = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
      crowdGain.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    }
    return;
  }
  if (!ensure() || crowdTimer) return;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.0001;
  crowdGain.connect(sfxBus);
  crowdLevel = 0;
  crowdTimer = setInterval(() => {
    if (!ctx || muted || crowdLevel < 0.02) return;
    const t = ctx.currentTime;
    noise(crowdGain, { start: t, dur: 0.2, gain: 0.11, band: 320 + Math.random() * 180, q: 1.6 });
    noise(crowdGain, { start: t + 0.04, dur: 0.16, gain: 0.07, band: 780 + Math.random() * 420, q: 1.3 });
    if (Math.random() < 0.62) {
      tone(crowdGain, {
        freq: 175 + Math.random() * 190,
        start: t,
        type: "sawtooth",
        gain: 0.02 + Math.random() * 0.015,
        attack: 0.04,
        release: 0.14 + Math.random() * 0.16,
        filter: 850 + Math.random() * 700,
      });
    }
  }, 130);
}

let partyTimer = null;
let partyGain = null;
let partyLevel = 0;
let partyStep = 0;

export function partyHear(amount) {
  if (!ensure()) return;
  if (!partyTimer) {
    partyGain = ctx.createGain();
    partyGain.gain.value = 0.0001;
    partyGain.connect(master);
    partyTimer = setInterval(() => {
      if (!ctx || muted || partyLevel < 0.015) return;
      const t = ctx.currentTime;
      const i = partyStep++;
      if (i % 2 === 0) pulse(partyGain, t, "kick");
      else pulse(partyGain, t, "hat");
      const bass = [36, 36, 43, 41, 36, 39, 41, 34][i % 8];
      if (i % 2 === 0) tone(partyGain, { freq: mtof(bass), start: t, type: "sawtooth", gain: 0.055, attack: 0.004, release: 0.2, filter: 320 });
      if (i % 4 === 2) tone(partyGain, { freq: mtof(bass + 19), start: t, type: "square", gain: 0.018, attack: 0.01, release: 0.16, filter: 1600 });
    }, 125);
  }
  const target = Math.max(0, Math.min(1, amount));
  partyLevel += (target - partyLevel) * 0.16;
  const now = ctx.currentTime;
  const vol = Math.max(0.0001, partyLevel * 0.72);
  partyGain.gain.cancelScheduledValues(now);
  partyGain.gain.setValueAtTime(Math.max(0.0001, partyGain.gain.value), now);
  partyGain.gain.linearRampToValueAtTime(vol, now + 0.08);
}

export function crowdHear(dist, inside) {
  if (!crowdGain || !ctx) return;
  const target = crowdAmount(dist, inside);
  crowdLevel += (target - crowdLevel) * 0.18;
  const now = ctx.currentTime;
  const vol = Math.max(0.0001, crowdLevel * 0.62);
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(Math.max(0.0001, crowdGain.gain.value), now);
  crowdGain.gain.linearRampToValueAtTime(vol, now + 0.08);
}

export function sfx(name) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + 0.01;
  switch (name) {
    case "turn":
      noise(sfxBus, { start: t, dur: 0.22, gain: 0.08, band: 2400, q: 0.6 });
      break;
    case "select":
      tone(sfxBus, { freq: 660, start: t, type: "triangle", gain: 0.05, release: 0.12 });
      break;
    case "item":
      tone(sfxBus, { freq: 784, start: t, type: "triangle", gain: 0.08, release: 0.5 });
      tone(sfxBus, { freq: 1175, start: t + 0.12, type: "triangle", gain: 0.08, release: 0.9 });
      break;
    case "up":
      tone(sfxBus, { freq: 523, slideTo: 784, start: t, gain: 0.06, release: 0.35 });
      break;
    case "down":
      tone(sfxBus, { freq: 140, slideTo: 50, start: t, gain: 0.25, release: 0.5 });
      noise(sfxBus, { start: t, dur: 0.3, gain: 0.05, band: 300 });
      break;
    case "ending":
      [50, 57, 62, 66, 69].forEach((m, k) => tone(sfxBus, { freq: mtof(m), start: t + k * 0.12, gain: 0.05, attack: 0.4, release: 4 }));
      break;
    case "horn":
      tone(sfxBus, { freq: 392, start: t, type: "square", gain: 0.05, attack: 0.01, release: 0.5, filter: 1400 });
      tone(sfxBus, { freq: 494, start: t, type: "square", gain: 0.05, attack: 0.01, release: 0.5, filter: 1400 });
      break;
    case "shot":
      noise(sfxBus, { start: t, dur: 0.07, gain: 0.22, band: 980, q: 0.55 });
      tone(sfxBus, { freq: 210, slideTo: 70, start: t, type: "square", gain: 0.07, release: 0.07, filter: 1400 });
      break;
    case "punch":
      noise(sfxBus, { start: t, dur: 0.12, gain: 0.25, band: 250, q: 1 });
      tone(sfxBus, { freq: 120, slideTo: 60, start: t, gain: 0.2, release: 0.12 });
      break;
    case "kick":
      noise(sfxBus, { start: t, dur: 0.16, gain: 0.32, band: 180, q: 1.1 });
      tone(sfxBus, { freq: 90, slideTo: 40, start: t, type: "sine", gain: 0.28, release: 0.18 });
      break;
    case "crash":
      noise(sfxBus, { start: t, dur: 0.4, gain: 0.3, band: 900, q: 0.5 });
      tone(sfxBus, { freq: 90, slideTo: 40, start: t, gain: 0.25, release: 0.3 });
      break;
    case "alarm":
      tone(sfxBus, { freq: 880, start: t, type: "square", gain: 0.03, release: 0.12, filter: 2000 });
      tone(sfxBus, { freq: 660, start: t + 0.15, type: "square", gain: 0.03, release: 0.12, filter: 2000 });
      break;
    case "drift":
      [50, 51, 56].forEach((m) => tone(sfxBus, { freq: mtof(m), start: t, type: "sawtooth", gain: 0.03, attack: 0.8, release: 4, filter: 700 }));
      break;
  }
}

let engineNodes = null;
export function engine(level) {
  if (!ctx) return;
  if (!engineNodes) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    const o2 = ctx.createOscillator();
    o2.type = "square";
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(f);
    o2.connect(f);
    f.connect(g).connect(master);
    o.start();
    o2.start();
    engineNodes = { o, o2, g };
  }
  const t = ctx.currentTime;
  const on = level != null;
  const v = Math.min(1, Math.abs(level || 0));
  engineNodes.g.gain.setTargetAtTime(on ? 0.05 + v * 0.05 : 0, t, 0.15);
  engineNodes.o.frequency.setTargetAtTime(38 + v * 80, t, 0.1);
  engineNodes.o2.frequency.setTargetAtTime(19 + v * 40, t, 0.1);
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch {}
  if (ctx) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.8, t + 0.3);
  }
  if (muted) hush();
  return muted;
}

export let lastSpoken = null;

export function hush() {}

export function say(who, text, onend) {
  lastSpoken = { who, text, engine: "text" };
  onend?.();
}
