import { expect, test } from "vite-plus/test";
import { createElementHolder } from "#/src/internal-element-holder.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { box } from "#/tests/support/dom.ts";

test("it holds the latest element its ref got, and says when it lets go of one", () => {
  const events: string[] = [];
  const [ref, held] = mount(() =>
    createElementHolder((element) => events.push(`let go of ${element.textContent}`)),
  );
  const [first, second] = [box("first"), box("second")];

  expect(held()).toBeUndefined();
  ref(first);
  flush();
  expect([held(), events]).toEqual([first, []]);
  ref(second);
  expect(held()).toBe(second);
  flush();
  expect([held(), events]).toEqual([second, ["let go of first"]]);
  ref(document.createElement("div"));
  expect(held()).toBe(second);
  ref(second);
  flush();
  unmount();
  expect([held(), events]).toEqual([undefined, ["let go of first", "let go of second"]]);
});
