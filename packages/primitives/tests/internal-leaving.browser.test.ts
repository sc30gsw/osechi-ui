import { createEffect, onCleanup } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createLeaving } from "#/src/internal-leaving.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";

test("createLeaving is false while its owner lives, and true in the owner's own cleanups, in one of its effects, and after", () => {
  const seen: [when: string, leaving: boolean][] = [];
  const isLeaving = mount(() => {
    const asked: { isLeaving: () => boolean } = { isLeaving: () => false };
    const ask = (when: string) => seen.push([when, asked.isLeaving()]);
    onCleanup(() => ask("a cleanup registered before it"));
    asked.isLeaving = createLeaving();
    onCleanup(() => ask("a cleanup registered after it"));
    createEffect(
      () => undefined,
      () => {
        ask("an effect");
        return () => ask("the cleanup of the effect");
      },
    );
    return asked.isLeaving;
  });
  flush();
  unmount();

  seen.push(["after", isLeaving()]);
  expect(Object.fromEntries(seen)).toEqual({
    "an effect": false,
    "the cleanup of the effect": true,
    "a cleanup registered before it": true,
    "a cleanup registered after it": true,
    after: true,
  });
});
