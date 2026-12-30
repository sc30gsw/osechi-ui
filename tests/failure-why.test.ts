import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { messagesOf } from "#/scripts/observed-tests-reporter.ts";
import { whyIn } from "#/scripts/pull-request-check/why.ts";

const branch = "/work/branch";
const [hereAt, thereAt] = [4001, 4002].map((port) => `:${port}`);
const base = join(tmpdir(), "pull-request-check-base-a1B2c3");

test.each([
  ["the checkout", `${branch}/scripts/a.ts is missing`, `${base}/scripts/a.ts is missing`],
  [
    "a frame of Chromium",
    `Error: no\n    at f (http://localhost${hereAt}/a.ts:12:3)`,
    `Error: no\n    at f (http://localhost${thereAt}/a.ts:10:3)`,
  ],
  [
    "a frame of WebKit and Firefox",
    `Error: no\nf@http://localhost${hereAt}/a.ts?v=ab12:12:3`,
    `Error: no\nf@http://localhost${thereAt}/a.ts?v=ff12:10:3`,
  ],
  [
    "a frame of WebKit below an await",
    `Error: no\nasync f@http://localhost${hereAt}/a.ts:12:3\nmodule code@http://localhost${hereAt}/a.ts:20:1`,
    `Error: no\nasync f@http://localhost${thereAt}/a.ts:10:3\nmodule code@http://localhost${thereAt}/a.ts:18:1`,
  ],
  ["a port", `no answer at http://127.0.0.1${hereAt}/`, `no answer at http://127.0.0.1${thereAt}/`],
  ["a time", "timed out after 2401 ms, or 2.4s", "timed out after 2399 ms, or 2.3s"],
  [
    "a temporary folder",
    `ENOENT: ${join(tmpdir(), "osechi-a8Xz")}/a.json`,
    `ENOENT: ${join(tmpdir(), "osechi-Q0pp")}/a.json`,
  ],
])("%s that differs between two runs leaves the failure the same", (_, here, there) => {
  expect(whyIn([here], branch)).toBe(whyIn([there], base));
});

test("a test tried again says the same once more", () => {
  expect(whyIn(["no", "no"], branch)).toBe(whyIn(["no"], base));
});

function thrownBy(run: () => void): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("nothing was thrown");
}

test("two lists of one entry that a message shortens alike are two failures", () => {
  const whyOf = (entry: string) => {
    const error = thrownBy(() => {
      expect([entry]).toEqual([]);
    });
    const { message } = error as Error;
    const diff = `- []\n+ [\n+   "${entry}",\n+ ]`;
    return { message, why: whyIn(messagesOf([{ message, diff }]), branch) };
  };
  const rootPart = whyOf("packages/core/src/Tooltip.tsx: exports no root part");
  const displayName = whyOf("packages/core/src/Tooltip.tsx: needs a display name");
  expect(rootPart.message).toBe(displayName.message);
  expect(rootPart.why).not.toBe(displayName.why);
});
