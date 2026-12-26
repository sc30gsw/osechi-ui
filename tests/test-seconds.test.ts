import { expect, test } from "vite-plus/test";
import { secondsOfTestLogs, testShardsOf } from "#/scripts/measure-tests.ts";

test(
  "the seconds of each test file are read from the logs of CI by project, whatever its colours, its result or the lines beside it",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    const logs = [
      [
        "2026-12-25T22:40:00.1234567Z  \u001B[32m✓\u001B[39m \u001B[30m\u001B[44m rules \u001B[49m\u001B[39m tests/rules/a.test.ts \u001B[2m(\u001B[22m4 tests\u001B[2m)\u001B[22m\u001B[33m 91514\u001B[2mms\u001B[22m\u001B[39m",
        "2026-12-25T22:40:01.1234567Z ✓ 688 modules transformed.",
        "2026-12-25T22:40:02.1234567Z  ✓  rules  tests/rules/short.test.ts (1 test) 900ms",
      ].join("\n"),
      "2026-12-25T22:40:03.1234567Z  ❯  browser (webkit)  packages/a/tests/a.browser.test.tsx (16 tests | 1 failed) 20554ms",
    ];

    expect(secondsOfTestLogs(logs)).toEqual({
      rules: { "tests/rules/a.test.ts": 92 },
      "browser (webkit)": { "packages/a/tests/a.browser.test.tsx": 21 },
    });
  },
);

test.for(["cancelled", "timed_out", null])(
  "a run with a test job whose conclusion is %j is refused, because its log may lack files",
  { tags: ["rule:pull-request-push-main"] },
  (conclusion) => {
    const whole = [
      { id: 1, name: "test (1)", conclusion: "success" },
      { id: 2, name: "test (2)", conclusion: "failure" },
    ];
    const other = { id: 3, name: "stories", conclusion: "cancelled" };

    expect(testShardsOf([...whole, other])).toEqual(whole);
    expect(() => testShardsOf([...whole, { id: 4, name: "test (3)", conclusion }])).toThrow(
      "The log of test (3) may lack test files",
    );
  },
);
