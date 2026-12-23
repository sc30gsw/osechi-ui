import * as fc from "fast-check";
import { createEffect, createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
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
];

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

test("a disposed owner hears no later resize", async () => {
  await resized(400);
  const matches = followed({ base: "base", md: "md" });
  matches[Symbol.dispose]();
  await resized(1500);
  expect(matches.seen).toEqual(["base"]);
});

const valuesOf = fc.record(
  { base: fc.nat(3), xs: fc.nat(3), sm: fc.nat(3), md: fc.nat(3), lg: fc.nat(3), xl: fc.nat(3) },
  { requiredKeys: [] },
);

test("for generated widths and values the value is the one a reader of the list finds", async (context) => {
  await assertProperty(
    context,
    fc.asyncProperty(
      fc.constantFrom(...widths),
      valuesOf,
      fc.array(fc.record({ width: fc.constantFrom(...widths), values: valuesOf }), {
        minLength: 1,
        maxLength: 4,
      }),
      async (width, first, steps) => {
        await resized(width);
        const [values, setValues] = createSignal<Library.MatchesValues<number>>(first);
        using matches = followed(values);
        const expected = (at: number, given: Library.MatchesValues<number>) =>
          names
            .filter((name) => at >= breakpointPixels[name])
            .reduce((held, name) => given[name] ?? held, given.base);
        expect(matches.seen.at(-1)).toBe(expected(width, first));
        for (const step of steps) {
          setValues(step.values);
          await resized(step.width);
          expect(matches.seen.at(-1)).toBe(expected(step.width, step.values));
        }
      },
    ),
    { numRuns: 60 },
  );
});
