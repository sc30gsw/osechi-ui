export type TransitionStop = {
  readonly alive: boolean;
  readonly keeps: boolean;
  readonly stopped: boolean;
};

export type StopEvent = "mount" | "change" | "settle" | "unmount";

export function stopAfter(stop: TransitionStop, event: StopEvent): TransitionStop {
  if (event === "mount") return stop.alive ? stop : { ...stop, alive: true };
  if (event === "change") return stop.alive && !stop.keeps ? { ...stop, stopped: true } : stop;
  if (event === "settle") return stop.stopped ? { ...stop, stopped: false } : stop;
  return { ...stop, alive: false, stopped: false };
}
