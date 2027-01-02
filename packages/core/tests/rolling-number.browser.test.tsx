import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { mounted } from "#/tests/direction-pages.tsx";

const { RollingNumber } = (await import("#/dist/index.js")) as typeof Library;

test("a digit keeps its element while other digits come before it and leave again", () => {
  const [value, setValue] = createSignal(42);
  using page = mounted(() => <RollingNumber value={value()} />);
  const lastTwo = () => [...page.host.querySelectorAll(".osechi-RollingNumber-digit")].slice(-2);
  const before = lastTwo();
  for (const next of [1042, 42, 43]) {
    setValue(next);
    flush();
    expect(
      lastTwo().map((digit, place) => digit === before[place]),
      String(next),
    ).toEqual([true, true]);
  }
});
