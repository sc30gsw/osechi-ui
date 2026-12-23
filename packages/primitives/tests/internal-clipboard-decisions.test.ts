import { expect, test } from "vite-plus/test";
import { copyAfter, type CopyState } from "#/src/internal-clipboard-decisions.ts";

const refused = new Error("refused");
const copied: CopyState = { latest: 2, outcome: { kind: "copied" } };
const failed: CopyState = { latest: 2, outcome: { kind: "failed", error: refused } };

test("a new copy counts from then on and leaves what shows", () => {
  expect(copyAfter(copied, { kind: "ask" })).toEqual({ ...copied, latest: 3 });
  expect(copyAfter(failed, { kind: "ask" })).toEqual({ ...failed, latest: 3 });
});

test("the result of the latest copy replaces what shows", () => {
  expect(copyAfter(failed, { kind: "written", copy: 2 })).toEqual(copied);
  expect(copyAfter(copied, { kind: "refused", copy: 2, error: refused })).toEqual(failed);
});

test("the result of an older copy changes nothing", () => {
  expect(copyAfter(failed, { kind: "written", copy: 1 })).toBe(failed);
  expect(copyAfter(copied, { kind: "refused", copy: 1, error: refused })).toBe(copied);
});

test("the timeout clears what shows and keeps the latest copy, and a reset drops that copy too", () => {
  expect(copyAfter(copied, { kind: "expire" })).toEqual({ latest: 2, outcome: { kind: "none" } });
  expect(copyAfter(copied, { kind: "reset" })).toEqual({ latest: 3, outcome: { kind: "none" } });
});
