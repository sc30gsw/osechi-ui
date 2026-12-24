export type AutoplaySignal = "press" | "release" | "focus" | "blur";

export type AutoplayState = {
  readonly playing: boolean;
  readonly resumes: boolean;
  readonly pressed: boolean;
  readonly focused: boolean;
};

type AutoplayStops = { readonly stopOnInteraction: boolean; readonly stopOnFocusIn: boolean };

function stopped(before: AutoplayState, { stopOnInteraction }: AutoplayStops): AutoplayState {
  return {
    ...before,
    playing: false,
    resumes: before.playing ? !stopOnInteraction : before.resumes,
  };
}

function resumed(before: AutoplayState): AutoplayState {
  if (!before.resumes || before.pressed || before.focused) return before;
  return { ...before, playing: true, resumes: false };
}

export function autoplayAfter(
  signal: AutoplaySignal,
  before: AutoplayState,
  stops: AutoplayStops,
): AutoplayState {
  switch (signal) {
    case "press":
      return stopped({ ...before, pressed: true }, stops);
    case "focus":
      return stops.stopOnFocusIn ? stopped({ ...before, focused: true }, stops) : before;
    case "release":
      return resumed({ ...before, pressed: false });
    case "blur":
      return resumed({ ...before, focused: false });
  }
}
