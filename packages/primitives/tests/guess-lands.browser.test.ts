import { action, createEffect, createMemo, createOptimistic, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import {
  createDebouncedValue,
  createMediaQuery,
  createQueue,
  createThrottledValue,
} from "#/src/index.ts";
import { createControllable } from "#/src/internal-controllable.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";

const readers: Record<string, (read: () => number) => () => unknown> = {
  createDebouncedValue: (read) => createDebouncedValue(read, 10)[0],
  createThrottledValue: (read) => createThrottledValue(read, 10),
  createQueue: (read) => createQueue({ initialValues: ["a", "b"], limit: read }).state,
  createMediaQuery: (read) => createMediaQuery(() => `(min-width: ${read()}px)`),
  createControllable: (read) =>
    createControllable<number>({ value: read, first: () => 0, onChange: () => undefined }).shown,
};

test.each(Object.entries(readers))(
  "%s that reads a guess and a value still on its first load lets the guess land",
  async (_, reader) => {
    const [saved, setSaved] = createSignal(false);
    const answer = Promise.withResolvers<number>();
    const save = Promise.withResolvers<void>();
    const seen: unknown[] = [];
    const setGuess = mount(() => {
      const [guess, set] = createOptimistic(() => saved());
      const loaded = createMemo(() => answer.promise);
      createEffect(
        reader(() => (guess() ? loaded() : loaded() + 1)),
        (now) => void seen.push(now),
      );
      return set;
    });
    flush();
    const saving = action(function* () {
      setGuess(true);
      yield save.promise;
      setSaved(true);
    })();
    flush();
    save.resolve();
    await saving;
    flush();
    expect(saved()).toBe(true);
    const before = seen.length;
    answer.resolve(1);
    await expect.poll(() => seen.length).toBeGreaterThan(before);
  },
);
