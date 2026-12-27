import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { overlaySeconds, renderSeconds, secondsOfLogs } from "#/scripts/measure-skill-checks.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const line = (skill: string, key: string, seconds: number) =>
  `2026-12-14T08:01:02.123Z check-seconds ${JSON.stringify({ skill, key, seconds })}`;

test(
  "the seconds of each check are read from the logs of every leg, whatever else a log holds",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const logs = [
      `noise\n${line("verify-a", "run:1", 12)}\n${line("verify-a", "break:odd name", 340)}\nmore`,
      `${line("verify-b", "run:1", 5)}\nverify-b: PASS (worktree install 100ms)`,
    ];
    expect(secondsOfLogs(logs)).toEqual({
      "verify-a": { "run:1": 12, "break:odd name": 340 },
      "verify-b": { "run:1": 5 },
    });
    expect(secondsOfLogs(["nothing here"])).toEqual({});
  },
);

test(
  "the rendered table lists skills and keys in order and reads back the same",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const seconds = { "verify-b": { "run:1": 5 }, "verify-a": { "run:2": 1, "break:x": 9 } };
    const source = renderSeconds("checkSeconds", seconds);
    expect(source.indexOf("verify-a")).toBeLessThan(source.indexOf("verify-b"));
    expect(source.indexOf("break:x")).toBeLessThan(source.indexOf("run:2"));
    await inTemporaryTree({ "table.ts": source }, async (directory) => {
      const loaded: unknown = await import(pathToFileURL(join(directory, "table.ts")).href);
      expect(Reflect.get(loaded as object, "checkSeconds")).toEqual(seconds);
    });
  },
);

test(
  "a run replaces the seconds of the checks it ran and keeps every other one, and a malformed line fails loudly",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const base = { "verify-a": { "run:1": 1 }, "verify-b": { "run:1": 2, "break:x": 4 } };
    expect(overlaySeconds(base, { "verify-b": { "run:1": 9, "run:2": 3 } })).toEqual({
      "verify-a": { "run:1": 1 },
      "verify-b": { "run:1": 9, "run:2": 3, "break:x": 4 },
    });
    expect(() => secondsOfLogs(['check-seconds {"skill":"verify-a","key":"run:1"}'])).toThrow(
      "Not a check-seconds line",
    );
  },
);
