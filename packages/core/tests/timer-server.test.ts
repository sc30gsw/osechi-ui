import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createTimer } from "#/dist/index.js";

test("the server renders createTimer at startMs with autoStart, and its commands do nothing there", () => {
  const calls: string[] = [];
  expect(
    renderToString(() => {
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
