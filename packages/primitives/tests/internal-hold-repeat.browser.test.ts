import { expect, test } from "vite-plus/test";
import { withHeldTimers } from "#/spec/gestures.ts";
import { createHeldRepeat } from "#/src/internal-hold-repeat.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("drop ends a hold with nothing more called, and a later start holds again", () => {
  withHeldTimers(replaced, (passes, waiting) => {
    const calls: string[] = [];
    const { start, stop, drop } = mount(() =>
      createHeldRepeat(() => calls.push("run"), {
        delay: 10,
        interval: 10,
        onStop: () => calls.push("stop"),
      }),
    );
    start();
    drop();
    stop();
    passes(1000);
    expect([calls, waiting()]).toEqual([["run"], 0]);
    start();
    passes(10);
    stop();
    expect(calls).toEqual(["run", "run", "run", "stop"]);
  });
});
