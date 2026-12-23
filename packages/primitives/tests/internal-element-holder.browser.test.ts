import { expect, test } from "vite-plus/test";
import { createElementHolder } from "#/src/internal-element-holder.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { box } from "#/tests/support/dom.ts";

test("it holds the latest element its ref got, and says when it lets go of one", () => {
  const events: string[] = [];
  const [ref, held] = mount(() => createElementHolder(() => events.push("let go")));
  const [first, second] = [box("first"), box("second")];

  expect(held()).toBeUndefined();
  ref(first);
  flush();
  expect([held(), events]).toEqual([first, []]);
  ref(second);
  flush();
  expect([held(), events]).toEqual([second, ["let go"]]);
  unmount();
  expect([held(), events]).toEqual([undefined, ["let go", "let go"]]);
});
