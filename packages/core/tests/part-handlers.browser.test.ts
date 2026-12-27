import { createRoot, createSignal, flush, merge } from "solid-js";
import { expect, test } from "vite-plus/test";
import { bindSlot } from "#/dist/headless.js";

test("a part keeps its handler of an event when a handler of another event joins it", () => {
  const [focuses, setFocuses] = createSignal(false);
  const { bound, dispose } = createRoot((end) => {
    const consumer = merge({ onClick: () => undefined } as Readonly<Record<string, unknown>>, () =>
      focuses() ? { onFocus: () => undefined } : {},
    );
    return { bound: bindSlot(consumer, {}, () => ({})), dispose: end };
  });
  const before = bound["onClick"];
  expect(bound["onFocus"]).toBeUndefined();

  setFocuses(true);
  flush();

  expect(bound["onFocus"]).toBeTypeOf("function");
  expect(bound["onClick"]).toBe(before);
  dispose();
});
