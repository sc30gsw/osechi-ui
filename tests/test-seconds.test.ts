import { expect, test } from "vite-plus/test";
import { secondsOfWholeLogs } from "#/scripts/measure-tests.ts";

const summary =
  "2026-12-25T22:44:44.1234567Z \u001B[2m Test Files \u001B[22m \u001B[1m\u001B[32m20 passed\u001B[39m\u001B[22m\u001B[90m (20)\u001B[39m";

test(
  "the seconds of each test file are read from the logs of CI by project, whatever its colours, its result or the lines beside it",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    const logs = {
      "test (1)": [
        "2026-12-25T22:40:00.1234567Z  \u001B[32m✓\u001B[39m \u001B[30m\u001B[44m rules \u001B[49m\u001B[39m tests/rules/a.test.ts \u001B[2m(\u001B[22m4 tests\u001B[2m)\u001B[22m\u001B[33m 91514\u001B[2mms\u001B[22m\u001B[39m",
        "2026-12-25T22:40:01.1234567Z ✓ 688 modules transformed.",
        "2026-12-25T22:40:02.1234567Z  ✓  rules  tests/rules/short.test.ts (1 test) 900ms",
        summary,
      ].join("\n"),
      "test (2)": [
        "2026-12-25T22:40:03.1234567Z  ❯  browser (webkit)  packages/a/tests/a.browser.test.tsx (16 tests | 1 failed) 20554ms",
        "2026-12-25T22:44:44.1234567Z  Test Files  1 failed | 20 passed (21)",
      ].join("\n"),
    };

    expect(secondsOfWholeLogs(logs)).toEqual({
      rules: { "tests/rules/a.test.ts": 92 },
      "browser (webkit)": { "packages/a/tests/a.browser.test.tsx": 21 },
    });
  },
);

test(
  "a log without the summary of its tests is refused, because it may lack files",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    const file = "2026-12-25T22:40:02.1234567Z  ✓  rules  tests/rules/a.test.ts (1 test) 9000ms";

    expect(() =>
      secondsOfWholeLogs({ "test (1)": `${file}\n${summary}`, "test (2)": file }),
    ).toThrow("The log of test (2) has no summary of its tests");
  },
);
