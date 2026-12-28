import { getOwner, isDisposed, onCleanup } from "solid-js";
import { expect, test } from "vite-plus/test";
import { inOwnRoot } from "#/src/internal-owner.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";

test("inOwnRoot runs its body in a root that is disposed before the owner's own cleanups, in whichever order they were registered", () => {
  const seen: boolean[] = [];
  mount(() => {
    const own: { isGone: () => boolean } = { isGone: () => false };
    onCleanup(() => seen.push(own.isGone()));
    const scope = inOwnRoot(getOwner);
    own.isGone = () => scope !== null && isDisposed(scope);
    onCleanup(() => seen.push(own.isGone()));
  });

  unmount();
  expect(seen).toEqual([true, true]);
});
