export type AutoplaySignal = "press" | "release" | "focus" | "blur";

export type AutoplayState = {
  readonly playing: boolean;
  readonly resumesAt: "release" | "blur" | "never";
};

type AutoplayStops = { readonly stopOnInteraction: boolean; readonly stopOnFocusIn: boolean };

function stoppedUntil(
  end: "release" | "blur",
  before: AutoplayState,
  { stopOnInteraction }: AutoplayStops,
): AutoplayState {
  if (!before.playing) return before;
  return { playing: false, resumesAt: stopOnInteraction ? "never" : end };
}

export function autoplayAfter(
  signal: AutoplaySignal,
  before: AutoplayState,
  stops: AutoplayStops,
): AutoplayState {
  switch (signal) {
    case "press":
      return stoppedUntil("release", before, stops);
    case "focus":
      return stops.stopOnFocusIn ? stoppedUntil("blur", before, stops) : before;
    case "release":
    case "blur":
      return before.resumesAt === signal ? { playing: true, resumesAt: "never" } : before;
  }
}
