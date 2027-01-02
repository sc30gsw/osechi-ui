import { afterEach, expect, test } from "vite-plus/test";
import { drawnUntil, soon } from "#/drawn-until.ts";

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

test("soon waits for a check that fails at first, and gives back what it returns", async () => {
  let tries = 0;
  const found = await soon(() => {
    tries += 1;
    if (tries < 3) throw new Error("not yet");
    return tries;
  });
  expect(found).toBe(3);
});

test("soon fails with the error of the check itself", async () => {
  framesAsSoonAsAsked();
  await expect(soon(() => expect(59, "the width").toBe(60))).rejects.toThrow(
    "the width: expected 59 to be 60",
  );
});
