import { ladderFrequency } from '../render/effects.js';

/**
 * Web Audio synthesis only (no sound files). The AudioContext is created on the
 * first call, which happens inside a key press, so browsers allow it to start.
 */
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(type, freq, dur, vol, slideTo) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    /** A rising blip: the pitch climbs with each correct letter of a word. */
    key(ladderIndex) {
      if (!ensure()) return;
      tone('triangle', ladderFrequency(ladderIndex), 0.09, 0.25);
    },
    /** A harsh metallic click for a wrong key. */
    typo() {
      if (!ensure()) return;
      tone('square', 180, 0.12, 0.2, 90);
      noise(0.06, 0.25, 6000);
    },
    /** A low boom for a bomber blast. */
    explosion() {
      if (!ensure()) return;
      noise(0.5, 0.7, 900);
      tone('sine', 120, 0.4, 0.5, 40);
    },
    /** A short sweep for a normal kill. */
    kill() {
      if (!ensure()) return;
      tone('sawtooth', 520, 0.12, 0.18, 1040);
    },
    setMuted(m) {
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.5;
    },
    get muted() {
      return muted;
    },
  };
}
