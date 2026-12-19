import { expect, test } from "vite-plus/test";
import { lateRead } from "#/apps/playground/tests/support/late-read.ts";

const wait = 60;

function after<T>(milliseconds: number, value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds, value));
}

test(
  "a read still in flight that returns within the wait is the late read",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    expect(await lateRead(after(10, "snapshot"), wait)).toBe("snapshot");
  },
);

test(
  "a read that returns after the wait is no late read, and the wait ends with it",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    const started = performance.now();
    expect(await lateRead(after(5_000, "snapshot"), wait)).toBeUndefined();
    expect(performance.now() - started).toBeLessThan(1_000);
  },
);

test(
  "a read that fails is no late read",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    expect(await lateRead(Promise.reject(new Error("the page closed")), wait)).toBeUndefined();
  },
);

test(
  "no read in flight is no late read, and nothing is waited for",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    const started = performance.now();
    expect(await lateRead(undefined, wait)).toBeUndefined();
    expect(performance.now() - started).toBeLessThan(wait);
  },
);
