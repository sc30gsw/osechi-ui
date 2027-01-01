import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { RollingNumber } = (await import("#/dist/index.js")) as typeof Library;

test("a digit keeps its element while other digits come before it and leave again", () => {
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => host.remove());
  const [value, setValue] = createSignal(42);
  onTestFinished(render(() => <RollingNumber value={value()} />, host));
  flush();
  const lastTwo = () => [...host.querySelectorAll(".osechi-RollingNumber-digit")].slice(-2);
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
