import { expect, test } from "vite-plus/test";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";

test(
  "Home and End step focus from a disabled tab to the first and the last enabled tab",
  { tags: ["rule:restated-model-tabs-tied"] },
  () => {
    const layout = { vertical: false, rightToLeft: false, loop: false };

    expect(stepPastDisabled([true, true, false], 1, "Home", layout)).toEqual({
      handled: true,
      to: 2,
    });
    expect(stepPastDisabled([false, true, true], 1, "End", layout)).toEqual({
      handled: true,
      to: 0,
    });
  },
);
