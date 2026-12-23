import { createComponent, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { createDelayedHover, createHovered, createMatches } from "#/dist/index.js";
import type { DelayedHoverHandlers } from "#/src/index.ts";

const shownOnTheServer = (read: () => string) =>
  renderToString(() => createComponent(() => read(), {}));

test("the server gives the base of createMatches, and nothing without one, and reads no window", () => {
  expect("window" in globalThis).toBe(false);
  expect(shownOnTheServer(() => createMatches({ base: "narrow", md: "wide" })())).toBe("narrow");
  expect(shownOnTheServer(() => String(createMatches({ md: "wide" })()))).toBe("undefined");
});

test("the server renders createHovered at -1 and a createDelayedHover that nothing asks", () => {
  expect(
    shownOnTheServer(() => {
      createDelayedHover({ open: () => undefined, close: () => undefined, openDelay: 100 });
      return String(createHovered()[0]());
    }),
  ).toBe("-1");
});

test("createMatches is typed with undefined only without a base", () => {
  expectTypeOf<ReturnType<typeof createMatches<number>>>().toExtend<() => number | undefined>();
  expectTypeOf(() => createMatches({ base: 1, md: 2 })()).returns.toEqualTypeOf<number>();
  expectTypeOf(() => createMatches({ md: 2 })()).returns.toEqualTypeOf<number | undefined>();
  expectTypeOf<ReturnType<typeof createDelayedHover>>().toEqualTypeOf<DelayedHoverHandlers>();
});
