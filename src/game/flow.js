const TRANSITIONS = {
  menu: { start: 'playing', learn: 'lessons', howto: 'howto', modes: 'modes', settings: 'settings', armory: 'armory', progress: 'progress', scores: 'scores' },
  scores: { back: 'menu' },
  name: { back: 'settings' },
  armory: { back: 'menu' },
  progress: { back: 'menu', practice: 'intro' },
  settings: { back: 'menu', name: 'name' },
  modes: { start: 'playing', back: 'menu' },
  howto: { back: 'menu', toLessons: 'lessons', toIntro: 'intro' },
  lessons: { back: 'menu', open: 'intro', howto: 'howto' },
  intro: { go: 'playing', back: 'lessons', howto: 'howto', toProgress: 'progress' },
  lessonResult: { retry: 'intro', back: 'lessons', toProgress: 'progress' },
  playing: { blur: 'paused', waveClear: 'upgrade', over: 'report', lessonDone: 'lessonResult' },
  paused: { focus: 'playing', quit: 'menu', toLessons: 'lessons', toProgress: 'progress' },
  upgrade: { picked: 'playing' },
  report: { again: 'playing', quit: 'menu', modes: 'modes' },
};

/** The screen state machine. Events that don't apply to the current state are ignored. */
export function createFlow() {
  const flow = {
    state: 'menu',
    send(event) {
      const next = TRANSITIONS[flow.state][event];
      if (next) flow.state = next;
    },
  };
  return flow;
}

/**
 * Advances the run clock by dtMs only while playing. Returns whether the
 * simulation should step this frame (false while paused or on any other screen).
 */
export function tickRun(flow, state, dtMs) {
  if (flow.state !== 'playing') return false;
  state.runMs += dtMs;
  return true;
}
