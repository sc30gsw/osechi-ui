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

export type MoveCall = "start" | "change" | "end";

export type RadialMoveCall = MoveCall | "changeEnd";

export type ScrubStep<Call> = { readonly scrub: Scrub; readonly calls: readonly Call[] };

export const resting: Scrub = Object.freeze({ active: false, waiting: false, ending: false });

export function moveAfter(scrub: Scrub, signal: ScrubSignal): ScrubStep<MoveCall> {
  if (signal === "disposed") return { scrub: resting, calls: [] };
  if (signal === "press") {
    const last: readonly MoveCall[] = scrub.ending ? ["end"] : [];
    return {
      scrub: { active: true, waiting: true, ending: false },
      calls: scrub.active ? [] : [...last, "start"],
    };
  }
  if (signal === "settle" && scrub.ending) return { scrub: resting, calls: ["end"] };
  if (signal === "gone" && (scrub.active || scrub.ending))
    return { scrub: resting, calls: ["end"] };
  if (!scrub.active) return { scrub, calls: [] };
  if (signal === "move")
    return { scrub: { active: true, waiting: true, ending: false }, calls: [] };
  const waited: readonly MoveCall[] = scrub.waiting ? ["change"] : [];
  if (signal === "frame")
    return { scrub: { active: true, waiting: false, ending: false }, calls: waited };
  if (signal === "release" || signal === "cancel") {
    return { scrub: { active: false, waiting: false, ending: true }, calls: waited };
  }
  return { scrub, calls: [] };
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
