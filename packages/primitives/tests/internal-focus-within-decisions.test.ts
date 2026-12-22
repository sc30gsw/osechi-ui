import { describe, expect, test } from "vite-plus/test";
import { type FocusWithinSignal, insideAfter } from "#/src/internal-focus-within-decisions.ts";

const after: Record<FocusWithinSignal, { held: boolean; notHeld: boolean }> = {
  entered: { held: true, notHeld: true },
  leftForAnElement: { held: false, notHeld: false },
  leftForNothing: { held: true, notHeld: false },
  foundInside: { held: true, notHeld: false },
  foundOutside: { held: false, notHeld: false },
};

describe.each(Object.entries(after))("%s", (signal, { held, notHeld }) => {
  test(`focus held is ${held ? "still held" : "gone"}`, () => {
    expect(insideAfter(true, signal as FocusWithinSignal)).toBe(held);
  });

  test(`focus not held is ${notHeld ? "held" : "still not held"}`, () => {
    expect(insideAfter(false, signal as FocusWithinSignal)).toBe(notHeld);
  });
});
