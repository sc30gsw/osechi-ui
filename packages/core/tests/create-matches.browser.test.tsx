import * as fc from "fast-check";
import { createEffect, createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { breakpointPixels } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createMatches } = (await import("#/dist/index.js")) as typeof Library;

const found = { width: window.innerWidth, height: window.innerHeight };
const names = ["xs", "sm", "md", "lg", "xl"] as const;
const widths = [
  400,
  ...names.flatMap((name) => [breakpointPixels[name] - 1, breakpointPixels[name]]),
  699,
  700,
  1100,
];
const ownPixels = { 700: 700, "1100px": 1100, "68.75em": 1100, "50rem": 800 };
const pixelsOf = { ...breakpointPixels, ...ownPixels };

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(async () => {
  await page.viewport(found.width, found.height);
  expect(gate.finishDescribed()).toEqual([]);
});

const resized = async (width: number) => {
  await page.viewport(width, found.height);
  await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
  flush();
};

function followed<T>(values: Parameters<typeof createMatches<T>>[0]) {
  const seen: (T | undefined)[] = [];
  const dispose = createRoot((dispose) => {
    createEffect(createMatches<T | undefined>(values), (value) => {
      seen.push(value);
    });
    return dispose;
  });
  flush();
  return { seen, [Symbol.dispose]: dispose };
}

test("a resize across every breakpoint changes the value once, with no value of a width in between", async () => {
  await resized(400);
  using matches = followed({ base: "base", xs: "xs", sm: "sm", md: "md", lg: "lg", xl: "xl" });
  await resized(1500);
  expect(matches.seen).toEqual(["base", "xl"]);
  await resized(400);
  expect(matches.seen).toEqual(["base", "xl", "base"]);
});

test("a list that takes on a breakpoint already reached gives its value at once, with no other value before it", async () => {
  await resized(1500);
  const [values, setValues] = createSignal<Library.MatchesValues<string>>({
    base: "base",
    sm: "sm",
  });
  using matches = followed(values);
  setValues({ base: "base", sm: "sm", 1400: "own" });
  flush();
  setValues({ base: "base", "1450px": "other" });
  flush();
  expect(matches.seen).toEqual(["sm", "own", "other"]);
});

test("a breakpoint that the theme does not name counts as not listed", async () => {
  await resized(400);
  using matches = followed({
    base: "base",
    huge: "huge",
    md: "md",
  } as Library.MatchesValues<string>);
  await resized(1500);
  expect(matches.seen).toEqual(["base", "md"]);
});

test("a list that the app writes as the viewport shrinks below every breakpoint gives its base at once", async () => {
  await resized(1500);
  const [values, setValues] = createSignal<Library.MatchesValues<string>>({
    base: "base",
    md: "md",
  });
  using matches = followed(values);
  const seenInResize: unknown[] = [];
  const rewritten = () => {
    setValues({ base: "new base", sm: "sm", md: "md" });
    flush();
    seenInResize.push([...matches.seen]);
  };
  window.addEventListener("resize", rewritten, { once: true });
  await resized(400);
  expect(seenInResize).toEqual([["md", "new base"]]);
});

test("a resize asks the browser for no new media query, because WebKit answers each one it was ever asked for until it collects them", async () => {
  await resized(400);
  using matches = followed({ base: "base", xs: "xs", sm: "sm", md: "md", lg: "lg", xl: "xl" });
  await resized(600);
  await resized(400);
  using asked = vi.spyOn(window, "matchMedia");
  await resized(1500);
  await resized(800);
  expect(matches.seen).toEqual(["base", "xs", "base", "xl", "sm"]);
  expect(asked).not.toHaveBeenCalled();
});

test("a disposed owner hears no later resize", async () => {
  await resized(400);
  const matches = followed({ base: "base", md: "md" });
  matches[Symbol.dispose]();
  await resized(1500);
  expect(matches.seen).toEqual(["base"]);
});

const valuesOf = fc.record(
  {
    base: fc.nat(3),
    xs: fc.nat(3),
    sm: fc.nat(3),
    md: fc.nat(3),
    lg: fc.nat(3),
    xl: fc.nat(3),
    700: fc.nat(3),
    "1100px": fc.nat(3),
    "68.75em": fc.nat(3),
    "50rem": fc.nat(3),
  },
  { requiredKeys: [] },
);

const listsAtOnce = 6;

const followedLists = fc.tuple(...Array.from({ length: listsAtOnce }, () => valuesOf));

const expected = (at: number, given: Library.MatchesValues<number>) =>
  Object.entries(pixelsOf)
    .filter(([key, pixels]) => at >= pixels && key in given)
    .toSorted(
      ([left, before], [right, after]) =>
        before - after || Object.keys(given).indexOf(left) - Object.keys(given).indexOf(right),
    )
    .reduce<number | undefined>((held, [key]) => Reflect.get(given, key) ?? held, given.base);

test("for generated widths and values the value is the one a reader of the list finds", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.constantFrom(...widths),
      followedLists,
      fc.array(fc.record({ width: fc.constantFrom(...widths), lists: followedLists }), {
        minLength: 1,
        maxLength: 4,
      }),
      async (width, first, steps) => {
        await resized(width);
        using all = new DisposableStack();
        const lists = first.map((given) => {
          const [values, setValues] = createSignal<Library.MatchesValues<number>>(given);
          return { setValues, matches: all.use(followed(values)) };
        });
        const found = () => lists.map(({ matches }) => matches.seen.at(-1));
        expect(found()).toEqual(first.map((given) => expected(width, given)));
        for (const step of steps) {
          for (const [at, { setValues }] of lists.entries()) setValues(step.lists[at] ?? {});
          await resized(step.width);
          expect(found()).toEqual(step.lists.map((given) => expected(step.width, given)));
        }
      },
    ),
    { numRuns: 15 },
  );
});
