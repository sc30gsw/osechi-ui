import { expect, test } from "vite-plus/test";
import { type Hold, holdAfter, notHeld } from "#/src/internal-hold-repeat-decisions.ts";

test("holdAfter counts each run of a hold, waits for the delay after the first and for the interval after the others", () => {
  const { hold: started } = holdAfter(notHeld, { kind: "start" });
  const first = holdAfter(started, { kind: "triggered", repeats: true });
  const second = holdAfter(first.hold, { kind: "triggered", repeats: true });

  expect([first.waits, second.waits]).toEqual(["delay", "interval"]);
  expect(second.hold).toEqual({ held: true, count: 2 });
  expect(holdAfter(second.hold, { kind: "triggered", repeats: false }).waits).toBe("none");
});

test("holdAfter gives each start a hold of its own, so the run of an older one can be told from it", () => {
  const { hold } = holdAfter(notHeld, { kind: "start" });

  expect(holdAfter(hold, { kind: "start" }).hold).not.toBe(hold);
  expect(holdAfter(hold, { kind: "due" }).hold).toBe(hold);
});

test("holdAfter calls onStop for a hold, and for nothing held calls nothing", () => {
  const held: Hold = { held: true, count: 3 };

  expect(holdAfter(held, { kind: "stop" })).toEqual({
    hold: notHeld,
    calls: ["onStop"],
    waits: "none",
  });
  expect(holdAfter(notHeld, { kind: "stop" }).calls).toEqual([]);
});
