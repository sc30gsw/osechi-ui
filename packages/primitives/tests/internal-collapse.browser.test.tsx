import { createSignal } from "solid-js";
import { describe, expect, test } from "vite-plus/test";
import { createCollapse, createHorizontalCollapse } from "#/src/index.ts";
import { flush } from "#/tests/support/browser-harness.ts";
import { rendered } from "#/tests/support/collapse-panel.tsx";
import { engineWait } from "#/tests/support/dom.ts";

describe.for([
  { axis: "height", make: createCollapse },
  { axis: "width", make: createHorizontalCollapse },
] as const)("$axis", ({ make }) => {
  test("a toggle reads a signal's duration and callbacks that read signals without a diagnostic", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const [duration] = createSignal(20);
    const [name] = createSignal("panel");
    const calls: string[] = [];
    const { panel } = rendered(make, {
      expanded,
      transitionDuration: duration,
      onTransitionStart: () => calls.push(`${name()} starts`),
      onTransitionEnd: () => calls.push(`${name()} ends`),
    });
    setExpanded(true);
    flush();
    expect(calls).toEqual(["panel starts"]);
    await expect.poll(() => calls, engineWait).toEqual(["panel starts", "panel ends"]);
    expect(panel.getAttribute("style")).toBe("box-sizing: border-box;");
  });
});
