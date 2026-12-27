import { createComponent, renderToString } from "@solidjs/web";
import type { Accessor } from "solid-js";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { createDelayedHover, createHovered, createMatches, createTimer } from "#/dist/index.js";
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

test("the server renders createTimer at startMs with autoStart, and its commands do nothing there", () => {
  const calls: string[] = [];
  expect(
    shownOnTheServer(() => {
      const timer = createTimer({
        autoStart: true,
        startMs: 90_000,
        targetMs: 90_000,
        onComplete: () => calls.push("onComplete"),
      });
      timer.start();
      timer.restart();
      return `${timer.value().totalMs} ${timer.running()} ${timer.paused()} ${timer.progress()}`;
    }),
  ).toBe("90000 false false 1");
  expect(calls).toEqual([]);
});

test("createMatches is typed with undefined without a base, and where a breakpoint may hold it", () => {
  expectTypeOf<ReturnType<typeof createMatches<number>>>().toExtend<() => number | undefined>();
  expectTypeOf(() => createMatches({ base: 1, md: 2 })()).returns.toEqualTypeOf<number>();
  expectTypeOf(() => createMatches(() => ({ base: 1, md: 2 }))()).returns.toEqualTypeOf<number>();
  expectTypeOf(() => createMatches({ base: 1, sm: 2, md: undefined })()).returns.toEqualTypeOf<
    number | undefined
  >();
  expectTypeOf((values: { base: number; md?: number }) =>
    createMatches(values)(),
  ).returns.toEqualTypeOf<number | undefined>();
  expectTypeOf(() => createMatches({ md: 2 })()).returns.toEqualTypeOf<number | undefined>();
  type Size = "sm" | "lg";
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
