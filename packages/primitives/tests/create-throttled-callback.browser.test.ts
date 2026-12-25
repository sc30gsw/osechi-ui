import { expect, test } from "vite-plus/test";
import { createThrottledCallback } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";

test("while calls keep coming it runs once in each wait, with every argument of the latest call", () => {
  const pass = heldClock();
  const ran: [number, string][] = [];
  const call = mount(() =>
    createThrottledCallback((at: number, name: string) => void ran.push([at, name]), 100),
  );

  for (const at of [0, 40, 80, 120, 160, 200, 240]) {
    call(at, `call ${at}`);
    pass(40);
  }
  pass(500);
  expect(ran).toEqual([
    [0, "call 0"],
    [80, "call 80"],
    [160, "call 160"],
    [240, "call 240"],
  ]);
});
