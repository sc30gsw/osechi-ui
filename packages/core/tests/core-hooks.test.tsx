import { createComponent, renderToString } from "@solidjs/web";
import type { Accessor } from "solid-js";
import { expect, expectTypeOf, test } from "vite-plus/test";
import {
  createDelayedHover,
  createHovered,
  createMatches,
  createVirtualRows,
} from "#/dist/index.js";
import type { DelayedHoverHandlers, MatchesValues } from "#/src/index.ts";

const shownOnTheServer = (read: () => string) =>
  renderToString(() => createComponent(() => read(), {}));

test("the server gives the base of createMatches, and nothing without one, and reads no window", () => {
  expect("window" in globalThis).toBe(false);
  expect(shownOnTheServer(() => createMatches({ base: "narrow", md: "wide" })())).toBe("narrow");
  expect(shownOnTheServer(() => createMatches({ base: "narrow", 1200: "wide" })())).toBe("narrow");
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

test("the server renders the first rows of createVirtualRows and a space for the rest", () => {
  const keys = Array.from({ length: 1000 }, (_, index) => String(index));
  const html = shownOnTheServer(() =>
    createVirtualRows({ keys: () => keys, estimateHeight: 40 })
      .entries()
      .map((entry) => (entry.kind === "row" ? entry.key : `space ${entry.height}`))
      .join(", "),
  );
  const drawn = html.split(", ").slice(0, -1);
  expect(drawn.length).toBeGreaterThan(0);
  expect(drawn).toEqual(keys.slice(0, drawn.length));
  expect(html.endsWith(`space ${(keys.length - drawn.length) * 40}`)).toBe(true);
});

test("createMatches is typed with undefined without a base, and where a breakpoint may hold it", () => {
  expectTypeOf<ReturnType<typeof createMatches<number>>>().toExtend<() => number | undefined>();
  expectTypeOf(() => createMatches({ base: 1, md: 2 })()).returns.toEqualTypeOf<number>();
  expectTypeOf(() =>
    createMatches({ base: 1, 1200: 2, "80em": 3, "90px": 4, "9rem": 5 })(),
  ).returns.toEqualTypeOf<number>();
  expectTypeOf(() => createMatches({ 1200: 2 })()).returns.toEqualTypeOf<number | undefined>();
  type Size = "sm" | "lg";
  expectTypeOf(() => createMatches(() => ({ md: 1, 1200: "auto" }))()).returns.toEqualTypeOf<
    number | string | undefined
  >();
  interface Mixed {
    md?: number;
    1200?: string;
  }
  expectTypeOf((values: Mixed) => createMatches(values)()).returns.toEqualTypeOf<
    number | string | undefined
  >();
  const passedOn = <T,>(values: { base?: T; md?: T }): Accessor<T | undefined> =>
    createMatches(values);
  expectTypeOf(passedOn<number>).returns.returns.toEqualTypeOf<number | undefined>();
  const narrowed = (): Accessor<Size | undefined> => createMatches({ md: "sm", 1200: "lg" });
  expectTypeOf(narrowed).returns.returns.toEqualTypeOf<Size | undefined>();
  interface Named {
    base?: number;
    md?: number;
  }
  expectTypeOf((values: Named) => createMatches(values)()).returns.toEqualTypeOf<
    number | undefined
  >();
  expectTypeOf((values: Named) => createMatches(() => values)()).returns.toEqualTypeOf<
    number | undefined
  >();
  expectTypeOf<"80em">().toExtend<keyof MatchesValues<number>>();
  expectTypeOf<"80vw">().not.toExtend<keyof MatchesValues<number>>();
  expectTypeOf(() => createMatches(() => ({ base: 1, md: 2 }))()).returns.toEqualTypeOf<number>();
  expectTypeOf(() => createMatches({ base: 1, sm: 2, md: undefined })()).returns.toEqualTypeOf<
    number | undefined
  >();
  expectTypeOf((values: { base: number; md?: number }) =>
    createMatches(values)(),
  ).returns.toEqualTypeOf<number | undefined>();
  expectTypeOf(() => createMatches({ md: 2 })()).returns.toEqualTypeOf<number | undefined>();
  expectTypeOf(() => createMatches<Size>({ base: "sm", md: "lg" })()).returns.toEqualTypeOf<
    Size | undefined
  >();
  expectTypeOf(() =>
    createMatches({ base: "sm", md: "lg" } as const)(),
  ).returns.toEqualTypeOf<Size>();
  const sizeWithAType = (): Accessor<Size> => createMatches({ base: "sm", md: "lg" });
  expectTypeOf(sizeWithAType).returns.returns.toEqualTypeOf<Size>();
  expectTypeOf<ReturnType<typeof createDelayedHover>>().toEqualTypeOf<DelayedHoverHandlers>();
});
