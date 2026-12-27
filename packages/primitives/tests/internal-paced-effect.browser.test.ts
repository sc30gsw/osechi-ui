import { action, createMemo, createOptimistic, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createPace } from "#/src/internal-pace.ts";
import { createPacedEffect } from "#/src/internal-paced-effect.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";

function pagesOpened() {
  const [page, setPage] = createSignal(1);
  const [options, setOptions] = createSignal("first");
  const seen: string[] = [];
  const pass = heldClock();
  mount(() =>
    createPacedEffect(
      createPace("throttle", { wait: 100 }),
      page,
      (now) => {
        seen.push(`open ${now}`);
        return () => void seen.push(`close ${now}`);
      },
      options,
    ),
  );
  flush();
  return { setPage, setOptions, seen, pass };
}

test("each run is cleaned up once, before the next run or when the component goes", () => {
  const { setPage, seen, pass } = pagesOpened();
  setPage(2);
  flush();
  expect(seen).toEqual(["open 1"]);
  pass(100);
  expect(seen).toEqual(["open 1", "close 1", "open 2"]);
  unmount();
  expect(seen).toEqual(["open 1", "close 1", "open 2", "close 2"]);
});

test("a change of what it starts over with ends the wait that runs", () => {
  const { setOptions, seen } = pagesOpened();
  setOptions("second");
  flush();
  expect(seen).toEqual(["open 1", "close 1", "open 1"]);
});

test("a source that reads a guess and a value still on its first load lets the guess land", async () => {
  const [saved, setSaved] = createSignal(false);
  const answer = Promise.withResolvers<string>();
  const save = Promise.withResolvers<void>();
  const seen: unknown[] = [];
  const shown = mount(() => {
    const [guess, setGuess] = createOptimistic(() => saved());
    const user = createMemo(() => answer.promise);
    createPacedEffect(
      createPace("throttle", { wait: 100 }),
      () => `${guess()} ${user()}`,
      (now) => void seen.push(now),
    );
    return { setGuess };
  });
  flush();
  const saving = action(function* () {
    shown.setGuess(true);
    yield save.promise;
    setSaved(true);
  })();
  flush();
  save.resolve();
  await saving;
  flush();
  expect(saved()).toBe(true);
  answer.resolve("ada");
  await expect.poll(() => seen).toEqual(["true ada"]);
});
