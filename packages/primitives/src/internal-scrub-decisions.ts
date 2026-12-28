export type Scrub = "resting" | "dragging" | "waiting" | "ending";

export type ScrubSignal =
  | "press"
  | "move"
  | "frame"
  | "release"
  | "cancel"
  | "settle"
  | "gone"
  | "disposed";

type MoveCall = "start" | "change" | "end";

type RadialMoveCall = MoveCall | "changeEnd";

export type ScrubStep<Call> = { readonly scrub: Scrub; readonly calls: readonly Call[] };

type ScrubSteps<Call> = {
  readonly [From in Scrub]?: {
    readonly [Signal in Exclude<ScrubSignal, "disposed">]?: ScrubStep<Call>;
  };
};

const moveSteps = {
  resting: {
    press: { scrub: "waiting", calls: ["start"] },
  },
  dragging: {
    press: { scrub: "waiting", calls: [] },
    move: { scrub: "waiting", calls: [] },
    release: { scrub: "ending", calls: [] },
    cancel: { scrub: "ending", calls: [] },
    gone: { scrub: "resting", calls: ["end"] },
  },
  waiting: {
    frame: { scrub: "dragging", calls: ["change"] },
    release: { scrub: "ending", calls: ["change"] },
    cancel: { scrub: "ending", calls: ["change"] },
    gone: { scrub: "resting", calls: ["end"] },
  },
  ending: {
    press: { scrub: "waiting", calls: ["end", "start"] },
    settle: { scrub: "resting", calls: ["end"] },
    gone: { scrub: "resting", calls: ["end"] },
  },
} as const satisfies ScrubSteps<MoveCall>;

const radialMoveSteps = {
  resting: {
    press: { scrub: "dragging", calls: ["start", "change"] },
  },
  dragging: {
    press: { scrub: "dragging", calls: ["change"] },
    move: { scrub: "dragging", calls: ["change"] },
    release: { scrub: "resting", calls: ["change", "changeEnd", "end"] },
    cancel: { scrub: "resting", calls: ["changeEnd", "end"] },
    gone: { scrub: "resting", calls: ["changeEnd", "end"] },
  },
} as const satisfies ScrubSteps<RadialMoveCall>;

function stepOf<Call>(steps: ScrubSteps<Call>, scrub: Scrub, signal: ScrubSignal): ScrubStep<Call> {
  if (signal === "disposed") return { scrub: "resting", calls: [] };
  return steps[scrub]?.[signal] ?? { scrub, calls: [] };
}

export function moveAfter(scrub: Scrub, signal: ScrubSignal): ScrubStep<MoveCall> {
  return stepOf(moveSteps, scrub, signal);
}

export function radialMoveAfter(scrub: Scrub, signal: ScrubSignal): ScrubStep<RadialMoveCall> {
  return stepOf(radialMoveSteps, scrub, signal);
}
