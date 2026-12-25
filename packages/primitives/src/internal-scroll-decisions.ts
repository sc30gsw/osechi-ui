import { clamped } from "#/src/internal-number.ts";

export type ScrollMove = { readonly from: number; readonly to: number };

export type ScrollPlace<S> = {
  readonly y: number;
  readonly state: S;
  readonly settling: boolean;
};

type ScrollSteps<S> = {
  readonly step: (state: S, move: ScrollMove) => S;
  readonly shift: (state: S, y: number) => S;
};

export function scrolledTo<S>(
  place: ScrollPlace<S>,
  to: number,
  steps: ScrollSteps<S>,
): ScrollPlace<S> {
  if (to === place.y) return place;
  return {
    y: to,
    state: place.settling
      ? steps.shift(place.state, to)
      : steps.step(place.state, { from: place.y, to }),
    settling: place.settling,
  };
}

export function directionOf(move: ScrollMove): "up" | "down" {
  return move.to < move.from ? "up" : "down";
}

export type HeadroomSetup = { readonly fixedAt: number; readonly distance: number };

export type Headroom = {
  readonly progress: number;
  readonly fixed: boolean;
  readonly pinnedByDirection: boolean;
};

function withinZeroAndOne(progress: number): number {
  return clamped(progress, 0, 1);
}

export function headroomAt(y: number, setup: HeadroomSetup): Headroom {
  const fixed = y <= setup.fixedAt;
  return { progress: fixed ? 1 : 0, fixed, pinnedByDirection: fixed };
}

function scrolledDown(state: Headroom, move: ScrollMove, setup: HeadroomSetup): number {
  return state.fixed ? move.to - setup.fixedAt : move.to - move.from;
}

function hiddenBy(scrolled: number, setup: HeadroomSetup): number {
  return setup.distance > 0 ? scrolled / setup.distance : Math.sign(scrolled);
}

export function headroomAfterScroll(
  state: Headroom,
  move: ScrollMove,
  setup: HeadroomSetup,
): Headroom {
  if (move.to <= setup.fixedAt) return headroomAt(move.to, setup);
  return {
    progress: withinZeroAndOne(state.progress - hiddenBy(scrolledDown(state, move, setup), setup)),
    fixed: false,
    pinnedByDirection: directionOf(move) === "up",
  };
}

export function headroomAfterShift(state: Headroom, y: number, setup: HeadroomSetup): Headroom {
  if (y <= setup.fixedAt) return headroomAt(y, setup);
  return { progress: state.progress, fixed: false, pinnedByDirection: state.pinnedByDirection };
}

type HeadroomCall = "onPin" | "onRelease" | "onFix";

export function headroomCalls(
  current: Headroom,
  previous: Headroom | undefined,
): readonly HeadroomCall[] {
  return [
    ...(current.pinnedByDirection && !previous?.pinnedByDirection ? (["onPin"] as const) : []),
    ...(!current.pinnedByDirection && previous?.pinnedByDirection ? (["onRelease"] as const) : []),
    ...(current.fixed && !previous?.fixed ? (["onFix"] as const) : []),
  ];
}
