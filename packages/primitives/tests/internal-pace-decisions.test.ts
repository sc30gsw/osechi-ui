import { expect, test } from "vite-plus/test";
import {
  type Pace,
  paceAfter,
  type PaceSignal,
  type Pacing,
  waits,
} from "#/src/internal-pace-decisions.ts";

const call = { kind: "called", leading: false, limit: false } as const;
const leadingCall = { kind: "called", leading: true, limit: false } as const;
const quiet = { kind: "quietEnded" } as const;

function ranAt(pacing: Pacing, signals: readonly PaceSignal[]): number[] {
  const held: { pace: Pace } = { pace: { phase: "idle", limited: false } };
  return signals.flatMap((signal, index) => {
    const step = paceAfter(pacing, held.pace, signal);
    held.pace = step.pace;
    return step.runs ? [index] : [];
  });
}

test("a debounced call runs once it is quiet, and after a leading one only a debounced value's does", () => {
  expect(ranAt("debouncedCall", [call, call, quiet])).toEqual([2]);
  expect(ranAt("debouncedCall", [leadingCall, leadingCall, quiet, leadingCall])).toEqual([0, 3]);
  expect(ranAt("debouncedValue", [leadingCall, leadingCall, quiet, leadingCall])).toEqual([
    0, 2, 3,
  ]);
});

test("a throttled call that comes during a wait runs at its end and starts another wait", () => {
  expect(ranAt("throttle", [leadingCall, leadingCall, quiet, leadingCall, quiet, quiet])).toEqual([
    0, 2, 4,
  ]);
});

test("the burst keeps the leading it started with", () => {
  expect(ranAt("debouncedCall", [call, leadingCall, quiet])).toEqual([2]);
  expect(ranAt("debouncedCall", [leadingCall, call, quiet])).toEqual([0]);
});

test("a limit that ends with nothing waiting leaves the wait after a leading call going", () => {
  expect(
    paceAfter("debouncedCall", { phase: "cooling", limited: true }, { kind: "limitEnded" }),
  ).toEqual({ pace: { phase: "cooling", limited: false }, runs: false, startsQuiet: false });
});

test("waits tells a call that has not run from a wait with none", () => {
  const phases = ["idle", "cooling", "queued", "surplus"] as const;
  expect(phases.filter((phase) => waits({ phase, limited: false }))).toEqual(["queued", "surplus"]);
});
