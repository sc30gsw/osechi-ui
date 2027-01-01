import { action, createMemo, createOptimistic, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createDebouncedEffect } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";

test("with the browser's own timers, it runs once for changes that come together, and cleans up when the component goes", async () => {
  const [query, setQuery] = createSignal("t");
  const seen: string[] = [];
  mount(() =>
    createDebouncedEffect(
      query,
      (text) => {
        seen.push(`open ${text}`);
        return () => void seen.push(`close ${text}`);
      },
      20,
    ),
  );
  for (const text of ["te", "tea"]) {
    setQuery(text);
    flush();
  }
  expect(seen).toEqual([]);
  await expect.poll(() => seen, engineWait).toEqual(["open tea"]);
  unmount();
  expect(seen).toEqual(["open tea", "close tea"]);
});

test("an option that reads a guess and a value still on its first load lets the guess land", async () => {
  const [saved, setSaved] = createSignal(false);
  const answer = Promise.withResolvers<number>();
  const save = Promise.withResolvers<void>();
  const seen: string[] = [];
  const setGuess = mount(() => {
    const [guess, set] = createOptimistic(() => saved());
    const wait = createMemo(() => answer.promise);
    createDebouncedEffect(
      () => "tea",
      (text) => void seen.push(text),
      () => (guess() ? wait() : wait() * 2),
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
  answer.resolve(20);
  await expect.poll(() => seen, engineWait).toEqual(["tea"]);
});

test("a change of maxWait alone counts for the next wait", async () => {
  const [query, setQuery] = createSignal("t");
  const [maxWait, setMaxWait] = createSignal(60_000);
  const seen: string[] = [];
  mount(() =>
    createDebouncedEffect(query, (text) => void seen.push(text), { delay: 60_000, maxWait }),
  );
  setMaxWait(20);
  flush();
  setQuery("te");
  flush();
  await expect.poll(() => seen, engineWait).toEqual(["te"]);
});
