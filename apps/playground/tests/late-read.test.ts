import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { expectReadToEqual, lateRead, snapshotAfterThePoll } from "#/tests/support/late-read.ts";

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
    expect(await lateRead(after(wait * 10, "snapshot"), wait)).toBeUndefined();
    expect(performance.now() - started).toBeLessThan(wait * 5);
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

const cut = new Error(
  "expect.poll(...).toMatchObject(...) timed out after 1000 ms\nlast: no read completed",
);
const judged = new Error(
  "expect.poll(...).toMatchObject(...) timed out after 1000 ms\nlast: expected 'first' to match 'late'",
);
const stopped = new Error(
  "expect.poll(...).toMatchObject(...) stopped at the attempt deadline after 200 ms\nlast: no read completed",
);

test(
  "when the poll timed out and no read completed, a read that returns within the wait is the snapshot",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    expect(await snapshotAfterThePoll({ inFlight: after(10, "snapshot"), cause: cut, wait })).toBe(
      "snapshot",
    );
  },
);

test(
  "when the poll ended for a reason other than the cut, a read still in flight is not waited for",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    const started = performance.now();
    expect(
      await snapshotAfterThePoll({ inFlight: after(wait * 10, "snapshot"), cause: stopped, wait }),
    ).toBeUndefined();
    expect(performance.now() - started).toBeLessThan(wait);
  },
);

test(
  "when the poll judged a read, a later read still in flight is not waited for",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  async () => {
    const started = performance.now();
    expect(
      await snapshotAfterThePoll({ inFlight: after(wait * 10, "late"), cause: judged, wait }),
    ).toBeUndefined();
    expect(performance.now() - started).toBeLessThan(wait);
  },
);

test(
  "the generated check asks snapshotAfterThePoll instead of waiting on every poll failure",
  { tags: ["rule:generated-check-tabs-disagreement"] },
  () => {
    const source = readFileSync(new URL("./tabs-protocol.e2e.ts", import.meta.url), "utf8");
    expect(source).toContain("snapshotAfterThePoll(");
    expect(source).not.toContain("lateRead(inFlight");
  },
);

test(
  "opening.ts bounds a stylesheet read with lateRead and defines no wait of its own",
  { tags: ["rule:opening-playground-page-until"] },
  () => {
    const source = readFileSync(new URL("./support/opening.ts", import.meta.url), "utf8");
    expect(source).toContain('from "#/tests/support/late-read.ts"');
    expect(source).toContain("lateRead(");
    expect(source).not.toContain("function within");
  },
);

const overTheCut = 1_500;

test(
  "a first read slower than the poll's cut passes when it returns what was expected",
  { tags: ["rule:replay-poll-waits-late-read"] },
  async () => {
    await expectReadToEqual(() => after(overTheCut, "snapshot"), "snapshot");
  },
);

test(
  "a first read slower than the poll's cut fails when it returns something else",
  { tags: ["rule:replay-poll-waits-late-read"] },
  async () => {
    await expect(expectReadToEqual(() => after(overTheCut, "late"), "snapshot")).rejects.toThrow(
      /late/,
    );
  },
);

function acrossTheCut<T>(value: T): Promise<T> {
  return new Promise((resolve) =>
    setTimeout(() => {
      for (const end = Date.now() + 100; Date.now() < end;);
      resolve(value);
    }, 950),
  );
}

test(
  "a first read that returns as the poll cuts is compared, though the poll judged none",
  { tags: ["rule:replay-poll-waits-late-read"] },
  async () => {
    await expectReadToEqual(() => acrossTheCut("snapshot"), "snapshot");
  },
);

test(
  "a read that completed and disagreed is judged by the poll, with no wait",
  { tags: ["rule:replay-poll-waits-late-read"] },
  async () => {
    let reads = 0;
    await expect(
      expectReadToEqual(() => {
        reads += 1;
        return reads === 1 ? after(10, "wrong") : after(overTheCut, "snapshot");
      }, "snapshot"),
    ).rejects.toThrow("timed out after 1000 ms");
  },
);

test(
  "a read that never returns fails with the poll's own error",
  { tags: ["rule:replay-poll-waits-late-read"] },
  async () => {
    await expect(
      expectReadToEqual(() => new Promise<string>(() => {}), "snapshot"),
    ).rejects.toThrow("no read completed");
  },
);

test(
  "only the helper and the generated check of Tabs give a poll a budget of one second",
  { tags: ["rule:replay-poll-waits-late-read"] },
  () => {
    const tests = new URL("./", import.meta.url);
    const budgets = readdirSync(tests, { encoding: "utf8", recursive: true })
      .filter((file) => file.endsWith(".ts"))
      .flatMap((file) =>
        (readFileSync(new URL(file, tests), "utf8").match(/timeout:\s*1_?000\b/g) ?? []).map(
          () => file,
        ),
      );
    expect(
      budgets.toSorted(),
      "a poll with a 1 s budget reads through expectReadToEqual in support/late-read.ts",
    ).toEqual(["support/late-read.ts", "tabs-protocol.e2e.ts"]);
  },
);
