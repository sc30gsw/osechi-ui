export type TransitionStop = {
  readonly alive: boolean;
  readonly keeps: boolean;
  readonly stopped: boolean;
};

export type StopEvent = "mount" | "change" | "serverChange" | "settle" | "unmount";

const answers: Readonly<Record<StopEvent, (stop: TransitionStop) => TransitionStop>> = {
  mount: (stop) => (stop.alive ? stop : { ...stop, alive: true }),
  change: (stop) => (stop.alive && !stop.keeps ? { ...stop, stopped: true } : stop),
  serverChange: (stop) => stop,
  settle: (stop) => (stop.stopped ? { ...stop, stopped: false } : stop),
  unmount: (stop) => ({ ...stop, alive: false, stopped: false }),
};

export function stopAfter(stop: TransitionStop, event: StopEvent): TransitionStop {
  return answers[event](stop);
}
