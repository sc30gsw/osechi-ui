import { createTimeout, createWindowEvent } from "@osechi/primitives";
import { type Accessor, createEffect, createSignal, untrack } from "solid-js";

const windowSettles = 200;

export function createQuiet(state: Accessor<string>, settles: Accessor<number>): Accessor<boolean> {
  const [settled, setSettled] = createSignal(untrack(state));
  const [resizing, setResizing] = createSignal(false);
  const changed = createTimeout(() => setSettled(untrack(state)), settles);
  const resized = createTimeout(() => setResizing(false), windowSettles);
  createEffect(
    state,
    () => {
      changed.clear();
      changed.start();
    },
    { defer: true },
  );
  createWindowEvent("resize", () => {
    setResizing(true);
    resized.clear();
    resized.start();
  });
  return () => state() !== settled() || resizing();
}
