import { ladderFrequency } from '../render/effects.js';

/**
 * Web Audio synthesis only (no sound files). The AudioContext is created on the
 * first call, which happens inside a key press, so browsers allow it to start.
 */
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicMuted = false;
  let musicGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume?.(); // browsers start audio only after a key press
      return true;
    }
    const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = musicMuted ? 0 : 0.18;
      musicGain.connect(master);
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

  // Background music: a small step sequencer (kick, hat, bass) scheduled ahead on the audio clock.
  // Tempo rises with intensity (later waves, zombies near the wall).
  const BASS = [55, 55, 65.41, 55, 73.42, 55, 65.41, 49];
  let timer = null;
  let step = 0;
  let nextAt = 0;
  let intensity = 0;
  function voice(type, freq, at, dur, vol, slideTo) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(musicGain);
    o.start(at);
    o.stop(at + dur + 0.02);
  }
  function schedule() {
    const stepSec = 60 / (96 + 44 * intensity) / 2; // eighth notes, 96 to 140 bpm
    while (nextAt < ctx.currentTime + 0.2) {
      const s = step % 8;
      if (s === 0 || s === 4) voice('sine', 120, nextAt, 0.18, 0.9, 40); // kick
      if (s % 2 === 1) voice('square', 6000, nextAt, 0.03, 0.05 + 0.1 * intensity); // hat
      voice('triangle', BASS[s] * (intensity > 0.6 && step % 16 >= 8 ? 1.5 : 1), nextAt, stepSec * 0.9, 0.35);
      nextAt += stepSec;
      step += 1;
    }
  }
  const music = {
    start() {
      if (timer || !ensure()) return;
      nextAt = ctx.currentTime + 0.05;
      timer = setInterval(schedule, 50);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
    setIntensity(v) {
      intensity = Math.max(0, Math.min(1, v));
    },
  };

  return {
    music,
    /** A heavy hit for breaking boss armour. */
    boss() {
      if (!ensure()) return;
      tone('sawtooth', 220, 0.3, 0.3, 55);
      noise(0.3, 0.5, 2000);
    },
    setMusicMuted(m) {
      musicMuted = m;
      if (musicGain) musicGain.gain.value = m ? 0 : 0.18;
    },
    get musicMuted() {
      return musicMuted;
    },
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
