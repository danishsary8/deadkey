const TRANSITIONS = {
  menu: { start: 'playing' },
  playing: { blur: 'paused', waveClear: 'upgrade', over: 'report' },
  paused: { focus: 'playing' },
  upgrade: { picked: 'playing' },
  report: { again: 'playing' },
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
