import { describe, expect, test } from "vite-plus/test";
import {
  moveAfter,
  radialMoveAfter,
  resting,
  type Scrub,
  type ScrubSignal,
} from "#/src/internal-scrub-decisions.ts";

type After = Scrub & { calls: readonly string[] };

const dragging = { ...resting, active: true };
const waiting = { ...dragging, waiting: true };
const ending = { ...resting, ending: true };

function told({ scrub, calls }: { scrub: Scrub; calls: readonly string[] }): After {
  return { ...scrub, calls };
}

describe("moveAfter", () => {
  const steps: [from: Scrub, signal: ScrubSignal, to: Scrub, calls: string[]][] = [
    [resting, "press", waiting, ["start"]],
    [dragging, "press", waiting, []],
    [ending, "press", waiting, ["end", "start"]],
    [dragging, "move", waiting, []],
    [waiting, "frame", dragging, ["change"]],
    [waiting, "release", ending, ["change"]],
    [dragging, "release", ending, []],
    [waiting, "cancel", ending, ["change"]],
    [ending, "settle", resting, ["end"]],
    [waiting, "gone", resting, ["end"]],
    [ending, "gone", resting, ["end"]],
    [resting, "gone", resting, []],
    [waiting, "disposed", resting, []],
    [ending, "disposed", resting, []],
    [resting, "move", resting, []],
    [resting, "release", resting, []],
  ];

  test.each(steps)("%o on %s", (from, signal, to, calls) => {
    expect(told(moveAfter(from, signal))).toEqual({ ...to, calls });
  });
});

describe("radialMoveAfter", () => {
  const steps: [from: Scrub, signal: ScrubSignal, to: Scrub, calls: string[]][] = [
    [resting, "press", dragging, ["start", "change"]],
    [dragging, "press", dragging, ["change"]],
    [dragging, "move", dragging, ["change"]],
    [dragging, "release", resting, ["change", "changeEnd", "end"]],
    [dragging, "cancel", resting, ["changeEnd", "end"]],
    [dragging, "gone", resting, ["changeEnd", "end"]],
    [resting, "gone", resting, []],
    [dragging, "disposed", resting, []],
    [resting, "move", resting, []],
  ];

  test.each(steps)("%o on %s", (from, signal, to, calls) => {
    expect(told(radialMoveAfter(from, signal))).toEqual({ ...to, calls });
  });
});
