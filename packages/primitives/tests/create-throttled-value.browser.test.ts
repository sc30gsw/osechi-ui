import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createThrottledValue } from "#/src/index.ts";
import { mount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";

test("while the source keeps changing a reader is told once in each wait, of the latest value", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal(0);
  const seen = mount(() => watch(createThrottledValue(source, 100)));

  for (const next of [1, 2, 3, 4, 5, 6, 7, 8]) {
    setSource(next);
    pass(40);
  }
  pass(500);
  expect(seen).toEqual([0, 1, 3, 5, 8]);
});
