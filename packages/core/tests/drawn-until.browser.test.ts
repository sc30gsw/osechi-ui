import { afterEach, expect, test } from "vite-plus/test";
import { drawnUntil } from "#/spec/fixtures.ts";

const nativeFrame = requestAnimationFrame.bind(globalThis);

afterEach(() => {
  globalThis.requestAnimationFrame = nativeFrame;
});

function framesAsSoonAsAsked(): void {
  globalThis.requestAnimationFrame = (callback) => {
    queueMicrotask(() => callback(performance.now()));
    return 1;
  };
}

test("drawnUntil waits past 60 frames when they arrive faster than a second", async () => {
  framesAsSoonAsAsked();
  let seen = 0;
  await drawnUntil(() => {
    seen += 1;
    return seen > 80;
  }, "the condition held");
  expect(seen).toBeGreaterThan(80);
});

test("drawnUntil throws when the condition never holds", async () => {
  framesAsSoonAsAsked();
  await expect(drawnUntil(() => false, "still waiting")).rejects.toThrow(
    "still waiting after 60 drawn frames and 1000 ms",
  );
});
