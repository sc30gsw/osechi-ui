import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { observedTestsOfE2eReport } from "#/scripts/e2e-report.ts";
import { messagesOf, parseObservedTests, threwOf } from "#/scripts/observed-tests-reporter.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { runOfItsLaws, verdictOf, type ObservedTest } from "#/scripts/skill-checks.ts";
import { defaultExecute } from "#/scripts/worktree-run.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

const fixturePackage = JSON.stringify({ name: "fixture", private: true, type: "module" });

const failuresOfEveryKind = `import * as fc from "fast-check";
import { describe, expect, test } from "vite-plus/test";

const step = (index: number): number => (index > 3 ? (undefined as never as { by: number }).by : index);

test("production throws", () => {
  expect(step(5)).toBe(5);
});

test("production throws inside a property", async () => {
  await fc.assert(fc.property(fc.integer({ min: 0, max: 9 }), (index) => {
    expect(step(index)).toBe(index);
  }));
});

describe("an assertion", () => {
  test("judges", () => {
    expect(step(1)).toBe(2);
  });

  test("judges inside a property", async () => {
    await fc.assert(fc.property(fc.integer({ min: 0, max: 9 }), (index) => {
      expect(index).toBeLessThan(3);
    }));
  });
});

test("a law throws its own error", () => {
  throw Object.assign(new Error("the spec entry does not hold"), { name: "SpecError" });
});

test("one name", () => {
  expect(step(5)).toBe(5);
});

test("one name", () => {
  expect(step(2)).toBe(3);
});

test("a law names the assertion it wraps", () => {
  throw new Error("the property failed", { cause: new Error("focus lands elsewhere") });
});

test("a law holds", () => {
  expect(step(2)).toBe(2);
});
`;

test(
  "a Vitest run reports each test once, and a failure that production threw where no assertion judged it, directly or inside a property, never counts as a break's failure, even beside a judged test of the same name, and the verdict names it",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const files = { "package.json": fixturePackage, "tests/a.test.ts": failuresOfEveryKind };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const observed = await defaultExecute(
        { tool: "vitest", files: ["tests/a.test.ts"] },
        directory,
        withoutTestRunnerVariables(),
      );
      const typeError = "TypeError: Cannot read properties of undefined (reading 'by')";

      expect(
        observed.tests.map(({ file, name, state, threw }) => ({ file, name, state, threw })),
      ).toEqual(
        [
          { name: "production throws", state: "failed", threw: typeError },
          { name: "production throws inside a property", state: "failed", threw: typeError },
          { name: "an assertion judges", state: "failed", threw: undefined },
          { name: "an assertion judges inside a property", state: "failed", threw: undefined },
          { name: "a law throws its own error", state: "failed", threw: undefined },
          { name: "one name", state: "failed", threw: typeError },
          { name: "one name", state: "failed", threw: undefined },
          { name: "a law names the assertion it wraps", state: "failed", threw: undefined },
          { name: "a law holds", state: "passed", threw: undefined },
        ].map((entry) => ({ file: "tests/a.test.ts", ...entry })),
      );
      expect(observed.tests.find(({ name }) => name === "an assertion judges")?.messages).toEqual([
        expect.stringMatching(/expected 1 to be 2[^]*\n- 2\n\+ 1\n/),
      ]);
      expect(
        verdictOf(
          {
            fail: [
              {
                file: "tests/a.test.ts",
                test: "an assertion judges",
                saying: "expected 1 to be 2",
              },
              { file: "tests/a.test.ts", test: "a law throws its own error" },
              { file: "tests/a.test.ts", test: "one name" },
              {
                file: "tests/a.test.ts",
                test: "a law names the assertion it wraps",
                saying: "focus lands elsewhere",
              },
            ],
          },
          observed,
        ),
      ).toEqual([]);
      expect(
        verdictOf({ fail: [{ file: "tests/a.test.ts", test: "production throws" }] }, observed),
      ).toEqual([
        [
          'No failed test matched expected failure: tests/a.test.ts test "production throws".',
          "Production threw where no assertion judged it, so these failures do not count. Catch the error in the test and assert on it:",
          `  tests/a.test.ts > production throws: ${typeError}`,
          `  tests/a.test.ts > production throws inside a property: ${typeError}`,
        ].join("\n"),
      ]);
    });
  },
);

const slowTests = `import * as fc from "fast-check";
import { expect, onTestFinished, test } from "vite-plus/test";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const within = (ms: number) => ({
  plugins: [fc.interruptAfterTimeLimit(ms, { failOnInterrupt: true })],
});

test("waits for ever", () => wait(60_000), 50);

test("cleans up for ever", () => {
  onTestFinished(() => wait(60_000), 50);
});

test("a property nothing breaks", () =>
  fc.assert(fc.asyncProperty(fc.integer(), () => wait(20)), within(100)));

test("a property broken before its time ends", () => {
  let runs = 0;
  return fc.assert(
    fc.asyncProperty(fc.integer({ min: 1000 }), async () => {
      runs += 1;
      if (runs > 1) await wait(2_000);
      expect(1).toBe(2);
    }),
    within(500),
  );
});

test("is judged", () => expect(1).toBe(2));
`;

test(
  "a test that only ran out of time, in its body, its cleanup or its property, never counts as a break's failure, unless the break names the timeout, and the verdict names the test",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const files = { "package.json": fixturePackage, "tests/a.test.ts": slowTests };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const observed = await defaultExecute(
        { tool: "vitest", files: ["tests/a.test.ts"] },
        directory,
        withoutTestRunnerVariables(),
      );
      const problemsOf = (law: string, saying?: string) =>
        verdictOf({ fail: [{ file: "tests/a.test.ts", test: law, saying }] }, observed);

      for (const law of ["waits for ever", "cleans up for ever", "a property nothing breaks"]) {
        expect(problemsOf(law)).toEqual([
          [
            `No failed test matched expected failure: tests/a.test.ts test "${law}".`,
            "These tests only ran out of time, which a busy machine does too, so they do not count. Where the break itself makes the test wait for ever, name the timeout in `saying`:",
            `  tests/a.test.ts > ${law}`,
          ].join("\n"),
        ]);
      }
      expect(problemsOf("waits for ever", "timed out in 50ms")).toEqual([]);
      expect(problemsOf("a property broken before its time ends")).toEqual([]);
      expect(problemsOf("is judged")).toEqual([]);
    });
  },
);

test.for([
  ["ACTION_FAILED: operation timed out in browser.goto http://127.0.0.1:1/", 1],
  ["TEST_TIMEOUT: test timed out after 60000 ms", 1],
  [
    "ACTION_FAILED: click timed out before the page answered; its input may have been dispatched",
    1,
  ],
  ["ACTION_FAILED: click timed out after its input was dispatched: locator.click: Timeout", 1],
  ["ASSERTION_FAILED: expect.poll(...).toContain(...) timed out after 5000 ms", 0],
  ["ACTION_FAILED: the button is covered by another element", 0],
] as const)(
  "an e2e test that fails with %j leaves %i problems, so an assertion that waited in vain still counts, on a busy machine too",
  { tags: ["rule:skill-checks-data-runner"] },
  ([message, problems]) => {
    const failed: ObservedTest = {
      file: "tests/a.e2e.ts",
      name: "opens",
      state: "failed",
      messages: [message],
      ms: 1,
    };
    const observed = { end: { kind: "exited", code: 1 }, output: "", tests: [failed] } as const;
    expect(verdictOf({ fail: [{ file: failed.file, test: failed.name }] }, observed)).toHaveLength(
      problems,
    );
  },
);

test(
  "a break whose law begins in the title of a describe and ends in the title of a test runs that test and no other",
  { tags: ["rule:skill-break-runs-its-laws"] },
  async () => {
    const files = {
      "package.json": fixturePackage,
      "tests/a.test.ts": `import { describe, expect, test } from "vite-plus/test";
describe("one run of every story (all)", () => {
  test("fails Broken for its own reason", () => expect(1).toBe(2));
  test("fails Other for its own reason", () => expect(1).toBe(2));
});
`,
    };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const law = "one run of every story (all) fails Broken for its own reason";
      const expectation = { fail: [{ file: "tests/a.test.ts", test: law }] };
      const observed = await defaultExecute(
        runOfItsLaws({ run: { tool: "vitest", files: ["tests/a.test.ts"] }, expect: expectation }),
        directory,
        withoutTestRunnerVariables(),
      );

      expect(verdictOf(expectation, observed)).toEqual([]);
      expect(
        observed.tests.filter(({ state }) => state !== "skipped").map(({ name }) => name),
      ).toEqual([law]);
    });
  },
);

const freezesAfterAFailure = `import { expect, test } from "vite-plus/test";
test("is judged", () => expect(1).toBe(2));
test("freezes", async () => {
  await new Promise((resolve) => setTimeout(resolve, 1_000));
  for (;;);
});
test("never runs", () => undefined);
`;

test(
  "a run that a test froze until its time was over still reports a test that ended a second before the freeze",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const files = { "package.json": fixturePackage, "tests/a.test.ts": freezesAfterAFailure };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const observed = await defaultExecute(
        { tool: "vitest", files: ["tests/a.test.ts"], timeoutMs: 12_000 },
        directory,
        withoutTestRunnerVariables(),
      );

      expect(observed.end).toEqual({ kind: "timedOut" });
      expect(observed.tests.map(({ name, state }) => ({ name, state }))).toEqual([
        { name: "is judged", state: "failed" },
      ]);
    });
  },
);

test(
  "a Vitest file that fails before its tests run is reported as its collection, which never holds",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const files = {
      "package.json": fixturePackage,
      "tests/b.test.ts": `throw new Error("the file cannot load");\n`,
    };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const observed = await defaultExecute(
        { tool: "vitest", files: ["tests/b.test.ts"] },
        directory,
        withoutTestRunnerVariables(),
      );

      expect(observed.tests).toEqual([
        {
          file: "tests/b.test.ts",
          name: "the file's collection",
          state: "failed",
          messages: [expect.stringContaining("the file cannot load")],
          ms: 0,
          collectionError: true,
        },
      ]);
      expect(
        verdictOf({ fail: [{ file: "tests/b.test.ts", test: "anything" }] }, observed),
      ).toEqual([
        "The run failed in its collection, which never counts as a holding result.\nWhat its files threw:\n  tests/b.test.ts: Error: the file cannot load",
      ]);
    });
  },
);

test(
  "an e2e test is reported beside an error that its run had outside every test",
  { tags: ["rule:pull-request-record-repeated"] },
  () => {
    const report = {
      run: {
        results: [result(["the modal"], "passed")],
        errors: [{ code: "HOOK_FAILED", message: "late" }],
      },
    };
    expect(observedTestsOfE2eReport(JSON.stringify(report), "apps/playground")).toMatchObject([
      { state: "passed", besideAnError: true },
    ]);
  },
);

test.for([
  [
    "after its tests",
    `import { afterAll } from "vite-plus/test";\nafterAll(() => { throw new Error("late"); });`,
  ],
  ["that nothing handles", `void Promise.reject(new Error("late"));`],
])(
  "a passed test is reported beside an error %s, and the output names that error",
  { tags: ["rule:pull-request-record-repeated"] },
  async ([, error]) => {
    const files = {
      "package.json": fixturePackage,
      "tests/b.test.ts": `import { test } from "vite-plus/test";\ntest("passes", () => {});\n${error}\n`,
    };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const { end, output, tests } = await defaultExecute(
        { tool: "vitest", files: ["tests/b.test.ts"] },
        directory,
        withoutTestRunnerVariables(),
      );
      expect(end).toEqual({ kind: "exited", code: 1 });
      expect(tests).toMatchObject([{ name: "passes", state: "passed", besideAnError: true }]);
      expect(output).toContain("An error outside every test: Error: late");
    });
  },
);

test(
  "an error is named by its message where the engine leaves that out of the stack, and a thrown value that is no error is shown as it is",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const inFirefox = {
      name: "TypeError",
      message: "x is undefined",
      stack: "at@http://a.ts:1:29",
    };
    expect(messagesOf([inFirefox])).toEqual(["TypeError: x is undefined\nat@http://a.ts:1:29"]);
    const inChromium = { ...inFirefox, stack: "TypeError: x is undefined\n    at a.ts:1:29" };
    expect(messagesOf([inChromium])).toEqual([inChromium.stack]);
    const inStorybook = {
      ...inFirefox,
      message: `\n\u001B[34mClick to debug the error directly in Storybook: http://a/?path=/story/b\u001B[39m\n\n${inFirefox.message}`,
    };
    expect(messagesOf([inStorybook])).toEqual(messagesOf([inFirefox]));
    expect(threwOf([inStorybook])).toBe("TypeError: x is undefined");
    expect(messagesOf([{ code: 1 }])).toEqual(["{ code: 1 }"]);
  },
);

test(
  "an error counts as thrown when its first error, followed through every cause it has not seen, is named as one the engine throws",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    for (const name of [
      "EvalError",
      "RangeError",
      "ReferenceError",
      "SyntaxError",
      "TypeError",
      "URIError",
    ]) {
      expect(threwOf([{ name, message: "it broke\nat a frame" }])).toBe(`${name}: it broke`);
    }
    for (const name of [undefined, "Error", "AssertionError", "SpecError", "NotAllowedError"]) {
      expect(threwOf([{ name, message: "it broke" }])).toBeUndefined();
    }
    expect(threwOf([])).toBeUndefined();
    expect(
      threwOf([
        { name: "TypeError", message: "first" },
        { name: "AssertionError", message: "second" },
      ]),
    ).toBe("TypeError: first");
    expect(
      threwOf([
        {
          name: "Error",
          message: "Property failed",
          cause: {
            name: "Error",
            message: "wrapped",
            cause: { name: "RangeError", message: "deep" },
          },
        },
      ]),
    ).toBe("RangeError: deep");
    expect(
      threwOf([{ name: "AssertionError", message: "judged", cause: { name: "TypeError" } }]),
    ).toBeUndefined();
    const first = { name: "Error", message: "first", cause: undefined as unknown };
    const second = { name: "TypeError", message: "second", cause: first };
    first.cause = second;
    expect(threwOf([first])).toBe("TypeError: second");
  },
);

test(
  "an observed-tests file that is truncated or holds entries of another shape gives only the entries of its own shape",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const entry: ObservedTest = {
      file: "tests/a.test.ts",
      name: "checks a",
      state: "failed",
      messages: ["expected 1 to be 2"],
      ms: 3,
    };
    const lines = (...values: readonly unknown[]) =>
      values.map((value) => JSON.stringify(value)).join("\n");
    expect(parseObservedTests(lines({ tests: [entry] }, [entry]))).toEqual([]);
    expect(
      parseObservedTests(
        `${lines({ ...entry, state: "pending" }, entry, { ...entry, messages: [1] })}\n{"file":"cut`,
      ),
    ).toEqual([entry]);
  },
);

function result(titlePath: readonly string[], status: string, overrides: object = {}): object {
  return {
    kind: "test",
    selected: true,
    file: "tests/a.e2e.ts",
    titlePath,
    status,
    attempts: [{ durationMs: 12, secondaryErrors: [] }],
    ...overrides,
  };
}

test(
  "an e2e run is judged per test from its report, so a law that passed does not reject a break because its title was printed",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const report = JSON.stringify({
      run: {
        results: [
          result(["the modal", "agrees with its model"], "passed"),
          result(["the modal", "closes on a press outside"], "failed", {
            attempts: [
              {
                durationMs: 30,
                error: { code: "ASSERTION_FAILED", message: "expected true to be false" },
                secondaryErrors: [{ code: "ERROR", message: "the page logged an error" }],
              },
            ],
          }),
          result(["the modal", "times out"], "timed-out"),
          result(["the modal", "passes on its retry"], "flaky"),
          result(["the modal", "is interrupted"], "interrupted"),
          result(["the modal", "is left out"], "skipped", { selected: false }),
          result(["a setup"], "failed", { kind: "setup" }),
        ],
      },
    });
    const tests = observedTestsOfE2eReport(report, "apps/playground");

    expect(tests).toEqual([
      {
        file: "apps/playground/tests/a.e2e.ts",
        name: "the modal agrees with its model",
        state: "passed",
        messages: [],
        ms: 12,
      },
      {
        file: "apps/playground/tests/a.e2e.ts",
        name: "the modal closes on a press outside",
        state: "failed",
        messages: [
          "ASSERTION_FAILED: expected true to be false",
          "ERROR: the page logged an error",
        ],
        ms: 30,
      },
      {
        file: "apps/playground/tests/a.e2e.ts",
        name: "the modal times out",
        state: "failed",
        messages: [],
        ms: 12,
      },
      {
        file: "apps/playground/tests/a.e2e.ts",
        name: "the modal passes on its retry",
        state: "passed",
        messages: [],
        ms: 12,
      },
      {
        file: "apps/playground/tests/a.e2e.ts",
        name: "the modal is interrupted",
        state: "skipped",
        messages: [],
        ms: 12,
      },
    ]);
    const observed = {
      end: { kind: "exited", code: 1 },
      output: "✓ |chromium| apps/playground/tests/a.e2e.ts > the modal > agrees with its model",
      tests,
    } as const;
    expect(
      verdictOf(
        {
          fail: [
            {
              file: "apps/playground/tests/a.e2e.ts",
              test: "closes on a press outside",
              saying: "expected true to be false",
            },
          ],
        },
        observed,
      ),
    ).toEqual([]);
    expect(
      verdictOf(
        { fail: [{ file: "apps/playground/tests/a.e2e.ts", test: "agrees with its model" }] },
        observed,
      ),
    ).toEqual([
      'No failed test matched expected failure: apps/playground/tests/a.e2e.ts test "agrees with its model".',
    ]);
    expect(observedTestsOfE2eReport("{truncated", "")).toEqual([]);
    expect(observedTestsOfE2eReport(report, "")[0]?.file).toBe("tests/a.e2e.ts");
  },
);

test(
  "a file whose tests never ran names the error that the run had outside its files",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const files = {
      "package.json": fixturePackage,
      "vite.config.ts": `import { defineConfig } from "vite-plus";
export default defineConfig({ test: { pool: "forks" } });
`,
      "tests/c.test.ts": `process.kill(process.pid, "SIGKILL");
await new Promise(() => {});
`,
    };
    await inTemporaryTree(files, async (directory) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(directory, "node_modules"));
      const observed = await defaultExecute(
        { tool: "vitest", files: ["tests/c.test.ts"] },
        directory,
        withoutTestRunnerVariables(),
      );

      expect(
        verdictOf({ fail: [{ file: "tests/c.test.ts", test: "anything" }] }, observed),
      ).toEqual([
        expect.stringMatching(/What its files threw:\n {2}tests\/c\.test\.ts: [^]*SIGKILL/),
      ]);
    });
  },
);
