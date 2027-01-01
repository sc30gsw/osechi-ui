import { expect, onTestFinished, test } from "vite-plus/test";
import type * as AfterTransitions from "#/src/after-transitions.ts";

const { afterTransitions, onceStill, transitionsOf } =
  (await import("#/dist/after-transitions.js")) as typeof AfterTransitions;

function box() {
  const element = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => element.remove());
  return element;
}

test("nothing that moves is told in the same task, and no element and a browser without getAnimations count as still", () => {
  const without = box();
  Object.defineProperty(without, "getAnimations", { value: undefined });
  const told: string[] = [];
  for (const [name, element] of Object.entries({ none: undefined, still: box(), without })) {
    expect(transitionsOf(element)).toEqual([]);
    afterTransitions(element, () => told.push(`after ${name}`));
    onceStill(element, () => told.push(`once ${name}`));
  }
  expect(told).toEqual([
    "after none",
    "once none",
    "after still",
    "once still",
    "after without",
    "once without",
  ]);
});
