import {
  phaseAfter,
  type ScrollEnd,
  type ScrollPhase,
  type ScrollSignal,
} from "#/packages/primitives/src/internal-scroll-into-view-decisions.ts";
import {
  dragAfter,
  type DragSignal,
} from "#/packages/primitives/src/internal-scroller-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

export function scrollerSuccessors(vars: Vars, after = dragAfter): Successor[] {
  const where = "Scroller";
  const draggable = booleanIn(vars.draggable, where);
  const drag = {
    dragging: booleanIn(vars.dragging, where),
    moved: booleanIn(vars.moved, where),
    swallowing: booleanIn(vars.swallowing, where),
  };
  const step = (label: string, signal?: DragSignal, click = "none"): Successor => ({
    label,
    to: { draggable, ...(signal === undefined ? drag : after(drag, signal)), click },
  });
  return [
    step("press", draggable ? "pressed" : "refused"),
    step("moveNear"),
    step("moveFar", "movedFar"),
    step("release", "released"),
    ...(drag.dragging ? [step("leave", "left")] : []),
    ...(drag.swallowing ? [step("noClickFollows", "expired")] : []),
    step("clickInside", "clicked", drag.swallowing ? "swallowed" : "reaches"),
    { label: "switchDraggable", to: { draggable: !draggable, ...drag, click: "none" } },
  ];
}

const phases: readonly ScrollPhase[] = ["idle", "running", "stopping"];
const lastFrame = 2;
const callAt: Record<ScrollEnd, string> = {
  finished: "onScrollFinish",
  stopped: "onScrollCancel",
};

export function scrollIntoViewSuccessors(vars: Vars, after = phaseAfter): Successor[] {
  const where = "ScrollIntoView";
  const held = stringIn(vars.phase, where);
  const phase = phases.find((each) => each === held);
  if (phase === undefined) throw new Error(`${where}: ${held} is no phase of a scroll.`);
  const progress = numberIn(vars.progress, where);
  const cancelable = booleanIn(vars.cancelable, where);
  const step = (
    label: string,
    signals: readonly ScrollSignal[],
    change: Partial<{ progress: number; cancelable: boolean }> = {},
  ): Successor => {
    const reached = { phase, called: "none" };
    for (const signal of signals) {
      const { phase: next, end } = after(reached.phase, signal);
      reached.phase = next;
      reached.called = end === undefined ? "none" : callAt[end];
    }
    return { label, to: { progress, cancelable, ...change, ...reached } };
  };
  return [
    step("startScroll", ["cancelled", "started", "frame"], { progress: 0 }),
    step("startAtOnce", ["cancelled", "started", "lastFrame"], { progress: lastFrame }),
    ...(phase === "idle"
      ? []
      : [
          step("nextFrame", [progress + 1 === lastFrame ? "lastFrame" : "frame"], {
            progress: progress + 1,
          }),
        ]),
    step("userScrolls", cancelable ? ["interrupted"] : []),
    step("cancelScroll", ["cancelled"]),
    step("switchCancelable", [], { cancelable: !cancelable }),
  ];
}
