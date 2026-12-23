export type Scrub = {
  readonly active: boolean;
  readonly waiting: boolean;
  readonly ending: boolean;
};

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

export const resting: Scrub = Object.freeze({ active: false, waiting: false, ending: false });

function afterADragOfMove(scrub: Scrub, signal: ScrubSignal): ScrubStep<MoveCall> {
  const waited: readonly MoveCall[] = scrub.waiting ? ["change"] : [];
  if (signal === "move") {
    return { scrub: { active: true, waiting: true, ending: false }, calls: [] };
  }
  if (signal === "frame") {
    return { scrub: { active: true, waiting: false, ending: false }, calls: waited };
  }
  if (signal === "release" || signal === "cancel") {
    return { scrub: { active: false, waiting: false, ending: true }, calls: waited };
  }
  return signal === "gone" ? { scrub: resting, calls: ["end"] } : { scrub, calls: [] };
}

export function moveAfter(scrub: Scrub, signal: ScrubSignal): ScrubStep<MoveCall> {
  if (signal === "disposed") return { scrub: resting, calls: [] };
  if (scrub.active && signal !== "press") return afterADragOfMove(scrub, signal);
  const last: readonly MoveCall[] = scrub.ending ? ["end"] : [];
  if (signal === "press") {
    return {
      scrub: { active: true, waiting: true, ending: false },
      calls: scrub.active ? [] : [...last, "start"],
    };
  }
  const isOver = signal === "settle" || signal === "gone";
  return isOver ? { scrub: resting, calls: last } : { scrub, calls: [] };
}

export function radialMoveAfter(scrub: Scrub, signal: ScrubSignal): ScrubStep<RadialMoveCall> {
  if (signal === "disposed") return { scrub: resting, calls: [] };
  if (signal === "press") {
    return {
      scrub: { active: true, waiting: false, ending: false },
      calls: scrub.active ? ["change"] : ["start", "change"],
    };
  }
  if (!scrub.active) return { scrub, calls: [] };
  if (signal === "move") return { scrub, calls: ["change"] };
  if (signal === "release") return { scrub: resting, calls: ["change", "changeEnd", "end"] };
  if (signal === "cancel" || signal === "gone") {
    return { scrub: resting, calls: ["changeEnd", "end"] };
  }
  return { scrub, calls: [] };
}
