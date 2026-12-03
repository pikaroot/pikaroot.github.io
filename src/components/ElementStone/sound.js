// Sound effects for the stones, synthesised with Web Audio as they play: no audio files.
// Each is timed against the length of the release it accompanies, and only ever starts
// from a click or key press.

const LOUDNESS = {nature: 1.9, sun: 1.35, water: 1.9, shadow: 0.85};

const between = (a, b) => a + Math.random() * (b - a);

function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** The building blocks, all starting at `t0` and feeding `out`. Times are in seconds. */
function kit(ctx, out, t0) {
  const noise = noiseBuffer(ctx);
  // [[time, value], ...]. Glides are exponential (so values stay above zero), except that a
  // sustained sound fades to silence in a straight line, or it would seem to stop early.
  const shape = (param, points) => {
    param.setValueAtTime(Math.max(points[0][1], 1e-4), t0 + points[0][0]);
    points.slice(1).forEach(([t, v]) => {
      if (v === 0 && !points.percussive) param.linearRampToValueAtTime(1e-4, t0 + t);
      else param.exponentialRampToValueAtTime(Math.max(v, 1e-4), t0 + t);
    });
  };
  const envelope = (points, to = out) => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    shape(gain.gain, points);
    gain.connect(to);
    return gain;
  };
  const run = (source, points) => {
    source.start(t0 + points[0][0]);
    source.stop(t0 + points[points.length - 1][0] + 0.05);
  };
  // a slow wobble added onto any parameter
  const wobble = (param, rate, depth, points) => {
    const lfo = ctx.createOscillator();
    const amount = ctx.createGain();
    lfo.frequency.value = rate;
    amount.gain.value = depth;
    lfo.connect(amount).connect(param);
    run(lfo, points);
  };
  return {
    wobble,
    envelope,
    /** filtered noise: wind, water, flame, leaves. Returns the filter for extra movement. */
    hiss({level, pitch, type = 'bandpass', q = 1}) {
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = between(0.9, 1.1);
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      shape(filter.frequency, pitch);
      source.connect(filter).connect(envelope(level));
      run(source, level);
      return filter;
    },
    /** an oscillator, optionally through a low-pass */
    tone({level, pitch, wave = 'sine', lowpass}) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      shape(osc.frequency, pitch);
      let tail = envelope(level);
      if (lowpass) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = lowpass;
        filter.connect(tail);
        tail = filter;
      }
      osc.connect(tail);
      run(osc, level);
      return osc;
    },
  };
}

/** a short percussive level curve */
const hit = (t, peak, length, attack = 0.005) =>
  Object.assign([[t, 0], [t + attack, peak], [t + length, 0]], {percussive: true});

const SOUNDS = {
  // a splash, water swirling round and round, and bubbles
  water(k, T) {
    k.hiss({type: 'highpass', pitch: [[0, 2500], [0.35, 900]], level: hit(0, 0.35, 0.4, 0.01)});
    const swirl = [[0, 0], [0.25, 0.5], [T * 0.65, 0.34], [T, 0]];
    const stream = k.hiss({q: 3.5, pitch: [[0, 350], [T * 0.35, 950], [T, 380]], level: swirl});
    k.wobble(stream.frequency, 4.3, 260, swirl);
    const under = k.hiss({type: 'lowpass', q: 6, pitch: [[0, 300], [T, 220]], level: swirl});
    k.wobble(under.frequency, 7.1, 120, swirl);
    for (let i = 0; i < 30; i += 1) {
      const t = (i / 30) * T * 0.85 + between(0, 0.09);
      const f = between(320, 1100);
      k.tone({pitch: [[t, f], [t + 0.09, f * between(1.7, 2.4)]], level: hit(t, between(0.05, 0.16), between(0.07, 0.13), 0.012)});
    }
  },
  // a whoosh and thump of ignition, then a fluttering roar full of crackles
  sun(k, T) {
    k.hiss({type: 'lowpass', pitch: [[0, 180], [0.22, 3200], [0.9, 600]], level: [[0, 0], [0.18, 0.75], [1, 0.05], [1.1, 0]]});
    k.tone({wave: 'triangle', pitch: [[0, 150], [0.45, 42]], level: hit(0, 0.55, 0.6, 0.01)});
    const burn = [[0.15, 0], [0.6, 0.45], [T * 0.7, 0.34], [T, 0]];
    const roar = k.hiss({type: 'lowpass', q: 1.5, pitch: [[0.15, 520], [T, 330]], level: burn});
    k.wobble(roar.frequency, 9.5, 170, burn);
    k.wobble(roar.frequency, 13.7, 120, burn);
    k.hiss({q: 0.7, pitch: [[0.15, 1700], [T, 1200]], level: burn.map(([t, v]) => [t, v * 0.22])});
    for (let i = 0; i < 55; i += 1) {
      const t = between(0.1, T * 0.9);
      k.hiss({type: 'highpass', pitch: [[t, between(1500, 5500)], [t + 0.03, 1500]], level: hit(t, between(0.08, 0.5) * (1 - t / T), between(0.008, 0.035), 0.001)});
    }
  },
  // wood creaking as it grows, leaves rustling, and a chime for each blossom
  nature(k, T) {
    for (let i = 0; i < 18; i += 1) {
      const t = (i / 18) * T * 0.46 + between(0, 0.06);
      const f = between(75, 150);
      // a creak: a buzzy note that sticks and slips
      const level = [[t, 0], [t + 0.02, 0.2], [t + 0.05, 0.04], [t + 0.075, 0.17], [t + 0.1, 0.03], [t + 0.125, 0.12], [t + 0.17, 0]];
      k.tone({wave: 'sawtooth', lowpass: between(500, 1100), pitch: [[t, f], [t + 0.17, f * between(1.15, 1.5)]], level});
      if (i % 3 === 0) k.tone({wave: 'triangle', pitch: [[t, between(260, 420)], [t + 0.07, 130]], level: hit(t, 0.22, 0.09, 0.002)});
    }
    const leaves = [[0, 0], [0.4, 0.17], [T * 0.5, 0.1], [T * 0.78, 0.03], [T * 0.86, 0.14], [T, 0]];
    const rustle = k.hiss({q: 0.9, pitch: [[0, 3200], [T * 0.5, 5200], [T, 2600]], level: leaves});
    k.wobble(rustle.frequency, 11, 1300, leaves);
    k.wobble(rustle.frequency, 6.3, 800, leaves);
    // a rising pentatonic phrase as the flowers open
    [659.3, 784, 987.8, 1174.7, 1318.5].forEach((f, i) => {
      const t = T * (0.43 + i * 0.045);
      k.tone({pitch: [[t, f], [t + 1.1, f]], level: hit(t, 0.13, 1.2, 0.008)});
      k.tone({pitch: [[t, f * 2.76], [t + 0.35, f * 2.76]], level: hit(t, 0.035, 0.35, 0.004)});
    });
  },
  // three acts, like the picture: drawn in, an eclipse bursting open, then swallowed
  shadow(k, T) {
    const burst = T * 0.25;
    const end = T * 0.8;
    k.hiss({q: 2.5, pitch: [[0, 180], [burst, 2600]], level: [[0, 0], [burst * 0.55, 0.07], [burst - 0.02, 0.6], [burst + 0.03, 0]]});
    k.tone({wave: 'sawtooth', lowpass: 420, pitch: [[0, 48], [burst, 140]], level: [[0, 0], [burst - 0.02, 0.3], [burst + 0.03, 0]]});
    k.tone({wave: 'triangle', pitch: [[burst, 140], [burst + 0.9, 34]], level: hit(burst, 0.85, 1.3, 0.008)});
    k.hiss({type: 'lowpass', pitch: [[burst, 2400], [burst + 0.6, 150]], level: hit(burst, 0.5, 0.75, 0.006)});
    const hum = [[burst, 0], [burst + 0.35, 0.2], [end, 0.17], [T, 0]];
    [[55, 'sawtooth'], [58.4, 'sawtooth'], [110.8, 'triangle']].forEach(([f, wave]) => k.tone({wave, lowpass: 380, pitch: [[burst, f], [T, f * 0.94]], level: hum}));
    const whisper = k.hiss({q: 9, pitch: [[burst, 900], [T, 700]], level: hum.map(([t, v]) => [t, v * 1.5])});
    k.wobble(whisper.frequency, 1.9, 420, hum);
    // two high notes just out of tune with each other, beating
    [622.3, 633].forEach((f) => k.tone({pitch: [[burst, f], [T, f * 0.9]], level: hum.map(([t, v]) => [t, v * 0.2])}));
    k.hiss({q: 3, pitch: [[end - 0.1, 2200], [T - 0.08, 110]], level: [[end - 0.1, 0], [T - 0.12, 0.5], [T - 0.05, 0]]});
    k.tone({wave: 'triangle', pitch: [[T - 0.1, 90], [T + 0.2, 40]], level: hit(T - 0.1, 0.5, 0.3, 0.008)});
  },
};

/** Schedule one element's sound on any audio context; returns the node that controls it. */
export function schedule(ctx, key, length, at = ctx.currentTime + 0.02) {
  const volume = ctx.createGain();
  volume.gain.value = 0.55 * LOUDNESS[key];
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -14;
  limit.ratio.value = 6;
  volume.connect(limit).connect(ctx.destination);
  SOUNDS[key](kit(ctx, volume, at), length);
  return volume;
}

let context = null;
let playing = null;

/** Quickly fade out whatever is sounding. */
export function hush() {
  if (!playing || !context) return;
  const old = playing;
  playing = null;
  old.gain.setTargetAtTime(0, context.currentTime, 0.04);
  setTimeout(() => old.disconnect(), 400);
}

/** Play an element's sound. Call from a click or key press, or browsers will stay silent. */
export function play(key, length) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (!context || context.state === 'closed') context = new Context();
    if (context.state !== 'running') context.resume();
    hush();
    playing = schedule(context, key, length);
  } catch {
    // sound is a nicety: never let it break the click
  }
}
