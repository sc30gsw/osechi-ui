import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { runSkillChecksInWorktree } from "#/scripts/run-skill-checks.ts";
import {
  parseVitestJsonReport,
  skillChecks,
  validateChecks,
  verdictOf,
  type CheckTree,
  type Expect,
  type Observed,
  type ObservedTest,
} from "#/scripts/skill-checks.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

function memoryTree(
  files: Record<string, string>,
  untracked: ReadonlySet<string> = new Set(),
): CheckTree {
  return {
    read: (path) => files[path],
    isTracked: (path) => path in files && !untracked.has(path),
    isVitestTestFile: (path) => /\.test\.tsx?$/.test(path),
  };
}

test(
  "validateChecks enforces proofs (b), (c), unique anchors, copy targets, and failure files",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const tree = memoryTree(
      {
        "packages/core/src/a.ts": "const x = 1;\nconst y = 1;\n",
        "packages/core/tests/a.test.ts": "test('a', () => {});",
        "apps/playground/tests/a.e2e.ts": "test('e2e', () => {});",
        "apps/storybook/fixtures/ZRound5.stories.tsx": "export const A = {};",
      },
      new Set(["apps/storybook/fixtures/ZRound5.stories.tsx"]),
    );

    const invalid = skillChecks({
      run: [{ tool: "vitest", files: ["apps/playground/tests/a.e2e.ts"] }],
      breaks: [
        {
          name: "duplicate anchor",
          why: "Anchor occurs twice.",
          edits: [{ file: "packages/core/src/a.ts", replace: "= 1;", with: "= 2;" }],
          steps: [
            {
              run: { tool: "vitest", files: ["packages/core/tests/a.test.ts"] },
              expect: { fail: [{ file: "packages/core/tests/other.test.ts" }] },
            },
          ],
        },
        {
          name: "untracked copy",
          why: "Fixture is not tracked (proof b).",
          edits: [
            {
              file: "apps/storybook/src/ZRound5.stories.tsx",
              copy: "apps/storybook/fixtures/ZRound5.stories.tsx",
            },
          ],
          steps: [
            {
              run: { tool: "vitest", files: ["packages/core/tests/a.test.ts"] },
              expect: { fail: [{ file: "packages/core/tests/a.test.ts" }] },
            },
          ],
        },
      ],
    });

    const { problems } = validateChecks("verify-demo", invalid, tree);
    expect(problems).toEqual([
      expect.stringContaining("`apps/playground/tests/a.e2e.ts` is not a Vitest test file"),
      expect.stringContaining("occurred 2 times (expected exactly 1)"),
      expect.stringContaining("`packages/core/tests/other.test.ts` is not in the step's run files"),
      expect.stringContaining(
        "copy source `apps/storybook/fixtures/ZRound5.stories.tsx` is not a tracked file",
      ),
    ]);
  },
);

test(
  "verdictOf enforces proofs (a), (c), othersPass, slowerThanMs, timeouts, and diagnostic runs",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    // Proof (a): missing printed output on a passing run
    expect(
      verdictOf(
        {
          pass: [{ file: "apps/storybook/src/Tabs.stories.tsx", test: "AwaitsTheCallback" }],
          printing: "Tabs's onChange",
          slowerThanMs: 500,
        },
        {
          exit: 0,
          output: "",
          tests: [
            {
              file: "apps/storybook/src/Tabs.stories.tsx",
              name: "AwaitsTheCallback",
              state: "passed",
              messages: [],
              ms: 600,
            },
          ],
        },
      ),
    ).toEqual(["The run printed no `Tabs's onChange`."]);

    // Proof (c): non-zero exit with 0 tests must not match an expected failure
    expect(
      verdictOf(
        { fail: [{ file: "packages/core/tests/a.test.ts" }] },
        { exit: 1, output: "No test files found", tests: [] },
      ),
    ).toEqual([expect.stringContaining("No failed test matched expected failure")]);

    // Timed-out or killed run never holds
    expect(
      verdictOf(
        { fail: [{ file: "packages/core/tests/a.test.ts" }] },
        { exit: null, timedOut: true, output: "", tests: [] },
      ),
    ).toEqual([expect.stringContaining("timed out or was killed")]);

    // Diagnostic run (vp check)
    expect(
      verdictOf(
        { fail: [{ file: "packages/core/src/a.ts", saying: "TS2322" }] },
        { exit: 1, diagnosticRun: true, output: "packages/core/src/a.ts: TS2322", tests: [] },
      ),
    ).toEqual([]);

    // parseVitestJsonReport
    const report = JSON.stringify({
      testResults: [
        {
          name: "/repo/packages/core/tests/a.test.ts",
          assertionResults: [
            {
              fullName: "suite > checks a",
              status: "failed",
              failureMessages: ["Counterexample: [1]"],
              duration: 42,
            },
          ],
        },
      ],
    });
    expect(parseVitestJsonReport(report, "/repo")).toEqual([
      {
        file: "packages/core/tests/a.test.ts",
        name: "suite > checks a",
        state: "failed",
        messages: ["Counterexample: [1]"],
        ms: 42,
      },
    ]);
  },
);

function testMatchesFailure(
  entry: ObservedTest,
  file: string,
  testName: string | undefined,
  saying: string | undefined,
): boolean {
  return (
    entry.state === "failed" &&
    entry.file === file &&
    (testName === undefined || entry.name.includes(testName)) &&
    (saying === undefined || entry.messages.some((message) => message.includes(saying)))
  );
}

function modelHolds(expectation: Expect, observed: Observed): boolean {
  if (observed.timedOut || observed.exit === null) return false;
  if ("fail" in expectation) {
    if (observed.exit === 0) return false;
    const allMatched = expectation.fail.every((failure) =>
      observed.tests.some((entry) =>
        testMatchesFailure(entry, failure.file, failure.test, failure.saying),
      ),
    );
    if (!allMatched) return false;
    if (expectation.othersPass) {
      const hasExtra = observed.tests.some(
        (entry) =>
          entry.state === "failed" &&
          !expectation.fail.some((failure) =>
            testMatchesFailure(entry, failure.file, failure.test, failure.saying),
          ),
      );
      if (hasExtra) return false;
    }
    return true;
  }
  if (observed.exit !== 0) return false;
  if (expectation.printing !== undefined && !observed.output.includes(expectation.printing)) {
    return false;
  }
  return expectation.pass.every((target) =>
    observed.tests.some(
      (entry) =>
        entry.state === "passed" &&
        entry.file === target.file &&
        entry.name.includes(target.test) &&
        (expectation.slowerThanMs === undefined || entry.ms >= expectation.slowerThanMs),
    ),
  );
}

test(
  "verdictOf agrees with its set-membership model across generated expectations and observations, and dropping a matched test breaks a holding verdict",
  { tags: ["rule:skill-checks-data-runner"] },
  async (context) => {
    const fileArb = fc.constantFrom("a.test.ts", "b.test.ts");
    const nameArb = fc.constantFrom("first", "second", "third");
    const msgArb = fc.constantFrom("Counterexample", "expected true", "boom");
    const observedTestArb: fc.Arbitrary<ObservedTest> = fc.record({
      file: fileArb,
      name: nameArb,
      state: fc.constantFrom("passed", "failed", "skipped"),
      messages: fc.array(msgArb, { maxLength: 2 }),
      ms: fc.integer({ min: 0, max: 1000 }),
    });
    const failExpectArb: fc.Arbitrary<Expect> = fc.record({
      fail: fc.array(
        fc.record({
          file: fileArb,
          test: fc.option(nameArb, { nil: undefined }),
          saying: fc.option(msgArb, { nil: undefined }),
        }),
        { minLength: 1, maxLength: 2 },
      ),
      othersPass: fc.option(fc.constant(true as const), { nil: undefined }),
    });
    const passExpectArb: fc.Arbitrary<Expect> = fc.record({
      pass: fc.array(fc.record({ file: fileArb, test: nameArb }), { minLength: 1, maxLength: 2 }),
      printing: fc.option(fc.constantFrom("printed-ok", "missing"), { nil: undefined }),
      slowerThanMs: fc.option(fc.constantFrom(100, 500), { nil: undefined }),
    });
    const expectArb = fc.oneof(failExpectArb, passExpectArb);
    const observedArb: fc.Arbitrary<Observed> = fc.record({
      exit: fc.constantFrom(0, 1, null),
      timedOut: fc.boolean(),
      output: fc.constantFrom("", "printed-ok"),
      tests: fc.array(observedTestArb, { maxLength: 4 }),
    });

    await assertProperty(
      context,
      fc.property(expectArb, observedArb, (expectation, observed) => {
        const verdict = verdictOf(expectation, observed);
        const expectedHold = modelHolds(expectation, observed);
        expect(verdict.length === 0).toBe(expectedHold);

        if (expectedHold && observed.tests.length > 0) {
          // Removing every test that matches the first expectation must break the verdict
          const remaining = observed.tests.filter((entry) => {
            if ("fail" in expectation) {
              const first = expectation.fail[0];
              return (
                first === undefined ||
                !testMatchesFailure(entry, first.file, first.test, first.saying)
              );
            }
            const first = expectation.pass[0];
            return (
              first === undefined ||
              !(
                entry.state === "passed" &&
                entry.file === first.file &&
                entry.name.includes(first.test)
              )
            );
          });
          expect(verdictOf(expectation, { ...observed, tests: remaining }).length).toBeGreaterThan(
            0,
          );
        }
      }),
      { numRuns: 300 },
    );
  },
);

function digestOf(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

test(
  "runSkillChecksInWorktree isolates edits from the caller checkout, passes SOLIX_PROPERTY_SEED, strips SOLIX_PACKAGES_BUILT, and rejects timeouts",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        "src/code.ts": "export const value = 1;\n",
        "fixtures/extra.ts": "export const extra = 2;\n",
      },
      (directory) => {
        const git = (args: readonly string[]): string => gitInScratchRepository(directory, args);
        git(["init"]);
        git(["add", "."]);
        git(["commit", "-m", "chore: init"]);

        const originalHash = digestOf(join(directory, "src/code.ts"));
        const previousBuilt = process.env.SOLIX_PACKAGES_BUILT;
        process.env.SOLIX_PACKAGES_BUILT = "production";
        const seenSeeds: (string | undefined)[] = [];
        const seenBuilt: (string | undefined)[] = [];
        let sawEditedWorktree = false;

        try {
          const checks = skillChecks({
            run: [{ tool: "vitest", files: ["tests/a.test.ts"] }],
            breaks: [
              {
                name: "mutate value and copy fixture",
                why: "Verifies isolation and seed propagation.",
                edits: [
                  { file: "src/code.ts", replace: "value = 1", with: "value = 2" },
                  { file: "src/copied.ts", copy: "fixtures/extra.ts" },
                ],
                steps: [
                  {
                    run: { tool: "vitest", files: ["tests/a.test.ts"], seed: 42 },
                    expect: { fail: [{ file: "tests/a.test.ts", saying: "seed=42" }] },
                  },
                ],
              },
            ],
          });

          const result = runSkillChecksInWorktree({
            repoRoot: directory,
            skill: "verify-scratch",
            checks,
            mode: "breaks",
            execute: (_run, worktree, env) => {
              seenSeeds.push(env.SOLIX_PROPERTY_SEED);
              seenBuilt.push(env.SOLIX_PACKAGES_BUILT);
              sawEditedWorktree =
                readFileSync(join(worktree, "src/code.ts"), "utf8").includes("value = 2") &&
                existsSync(join(worktree, "src/copied.ts"));
              const failed = env.SOLIX_PROPERTY_SEED === "42";
              return {
                exit: failed ? 1 : 0,
                output: "",
                tests: [
                  {
                    file: "tests/a.test.ts",
                    name: "checks value",
                    state: failed ? "failed" : "passed",
                    messages: failed ? ["seed=42"] : [],
                    ms: 5,
                  },
                ],
              };
            },
          });

          expect(result.ok, result.problems.join("\n")).toBe(true);
          expect(sawEditedWorktree).toBe(true);
          expect(seenSeeds).toEqual(["42"]);
          expect(seenBuilt).toEqual([undefined]);

          // Caller checkout is completely untouched
          expect(git(["status", "--porcelain"]).trim()).toBe("");
          expect(digestOf(join(directory, "src/code.ts"))).toBe(originalHash);
          expect(existsSync(join(directory, "src/copied.ts"))).toBe(false);

          // A timed-out run never counts as a holding failure
          const timedOutResult = runSkillChecksInWorktree({
            repoRoot: directory,
            skill: "verify-scratch",
            checks,
            mode: "breaks",
            execute: () => ({ exit: null, timedOut: true, output: "", tests: [] }),
          });
          expect(timedOutResult.ok).toBe(false);
          expect(timedOutResult.problems[0]).toContain("timed out or was killed");
        } finally {
          if (previousBuilt === undefined) delete process.env.SOLIX_PACKAGES_BUILT;
          else process.env.SOLIX_PACKAGES_BUILT = previousBuilt;
        }
      },
    );
  },
);
