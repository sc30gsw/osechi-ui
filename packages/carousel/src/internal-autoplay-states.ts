export type AutoplaySignal = "press" | "release" | "focus" | "blur";

export type AutoplayState = {
  readonly playing: boolean;
  readonly resumes: boolean;
  readonly pressed: boolean;
  readonly focused: boolean;
};

type AutoplayStops = { readonly stopOnInteraction: boolean; readonly stopOnFocusIn: boolean };

type Holds = Pick<AutoplayState, "pressed" | "focused">;

function stopped(before: AutoplayState, stops: AutoplayStops, holds: Holds): AutoplayState {
  return {
    playing: false,
    resumes: before.playing ? !stops.stopOnInteraction : before.resumes,
    pressed: holds.pressed,
    focused: holds.focused,
  };
}

const isLetGo = (holds: Holds) => !holds.pressed && !holds.focused;

function released(before: AutoplayState, holds: Holds): AutoplayState {
  return {
    playing: before.playing || (before.resumes && isLetGo(holds)),
    resumes: before.resumes && !isLetGo(holds),
    pressed: holds.pressed,
    focused: holds.focused,
  };
}

export function autoplayAfter(
  signal: AutoplaySignal,
  before: AutoplayState,
  stops: AutoplayStops,
): AutoplayState {
  switch (signal) {
    case "press":
      return stopped(before, stops, { pressed: true, focused: before.focused });
    case "focus":
      return stops.stopOnFocusIn
        ? stopped(before, stops, { pressed: before.pressed, focused: true })
        : before;
    case "release":
      return released(before, { pressed: false, focused: before.focused });
    case "blur":
      return released(before, { pressed: before.pressed, focused: false });
  }
}
