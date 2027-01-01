import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { createScrollSpy } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { attached } from "#/tests/support/dom.ts";

function headingAt(top: number): HTMLElement {
  const heading = attached(document.createElement("h3"));
  Object.assign(heading.style, { position: "fixed", top: `${top}px`, margin: "0" });
  return heading;
}

const tops = fc.array(fc.integer({ min: -400, max: 400 }), { minLength: 1, maxLength: 8 });

test("for generated headings and offsets, the active one is as near to the offset as any, the last of those as near, at first and after each scroll", async (context) => {
  await assertProperty(
    context,
    fc.property(
      tops,
      fc.array(tops, { maxLength: 3 }),
      fc.integer({ min: -200, max: 200 }),
      (first, moves, offset) => {
        const headings = first.map(headingAt);
        const { active } = mount(() => createScrollSpy({ selector: "h3", offset }));
        flush();
        const expectTheNearest = (at: readonly number[]) => {
          const distances = at.map((top) => Math.abs(top - offset));
          expect(active()).toBe(distances.lastIndexOf(Math.min(...distances)));
        };
        expectTheNearest(first);
        for (const move of moves) {
          const at = first.map((top, index) => move[index] ?? top);
          for (const [index, heading] of headings.entries()) heading.style.top = `${at[index]}px`;
          window.dispatchEvent(new Event("scroll"));
          flush();
          expectTheNearest(at);
        }
        unmount();
        for (const heading of headings) heading.remove();
      },
    ),
  );
});

test("a scroll that leaves the same heading active changes neither the data nor the headings in it", () => {
  headingAt(0);
  const spy = mount(() => createScrollSpy({ selector: "h3" }));
  flush();
  const data = spy.data();

  window.dispatchEvent(new Event("scroll"));
  flush();
  expect(spy.data()).toBe(data);
});

test("a heading without an id keeps the one it was given when another comes before it", () => {
  const [first, second] = [headingAt(0), headingAt(100)];
  const spy = mount(() => createScrollSpy({ selector: "h3" }));
  flush();
  const idsOf = () => spy.data().map(({ id }) => id);
  const given = idsOf();
  expect(new Set(given).size).toBe(2);

  const before = headingAt(-100);
  first.before(before);
  spy.reinitialize();
  flush();
  expect(idsOf().slice(1)).toEqual(given);
  for (const heading of [first, second, before]) heading.remove();
});

test("getNode gives the heading that was read while it is on the page, also when another comes before it", () => {
  const heading = headingAt(0);
  const spy = mount(() => createScrollSpy({ selector: "h3" }));
  flush();

  heading.before(headingAt(50));
  expect(spy.data()[0]?.getNode()).toBe(heading);
});
