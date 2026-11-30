/**
 * Fixed-timestep helper: call advance() with the real frame time and it
 * returns how many fixed simulation steps to run. If the tab was stalled,
 * the backlog is dropped instead of causing a burst of catch-up steps.
 */
export function createFixedStepper({ stepMs, maxCatchUpSteps }) {
  let acc = 0;
  return {
    advance(frameDeltaMs) {
      acc += frameDeltaMs;
      let steps = Math.floor(acc / stepMs);
      if (steps > maxCatchUpSteps) {
        steps = maxCatchUpSteps;
        acc = 0;
      } else {
        acc -= steps * stepMs;
      }
      return steps;
    },
  };
}

const STEP_MS = 1000 / 60;

/** Starts a requestAnimationFrame loop. Browser only. */
export function startLoop({ update, render }) {
  const stepper = createFixedStepper({ stepMs: STEP_MS, maxCatchUpSteps: 5 });
  let last = performance.now();
  let handle = 0;
  let running = true;

  function frame(now) {
    if (!running) return;
    const steps = stepper.advance(now - last);
    last = now;
    for (let i = 0; i < steps; i++) update(STEP_MS / 1000);
    render();
    handle = requestAnimationFrame(frame);
  }
  handle = requestAnimationFrame(frame);

  return {
    stop() {
      running = false;
      cancelAnimationFrame(handle);
    },
  };
}
