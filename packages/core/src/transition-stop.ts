export type TransitionStop = {
  readonly alive: boolean;
  readonly keeps: boolean;
  readonly stopped: boolean;
};

export type StopEvent = "mount" | "change" | "serverChange" | "settle" | "unmount";

export function stopAfter(stop: TransitionStop, event: StopEvent): TransitionStop {
  switch (event) {
    case "mount":
      return stop.alive ? stop : { ...stop, alive: true };
    case "change":
      return stop.alive && !stop.keeps ? { ...stop, stopped: true } : stop;
    case "serverChange":
      return stop;
    case "settle":
      return stop.stopped ? { ...stop, stopped: false } : stop;
    case "unmount":
      return { ...stop, alive: false, stopped: false };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
