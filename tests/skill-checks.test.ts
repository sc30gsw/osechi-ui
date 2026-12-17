import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  linkSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { trackedStories } from "#/scripts/storybook-stories.ts";
import {
  replaceFileAtomically,
  affectedSkills,
  receiptOfSkillRun,
  repositoryTree,
  runSkillsInWorktrees,
} from "#/scripts/run-skill-checks.ts";
import {
  describeEnd,
  skillChecks,
  validateChecks,
  verdictOf,
  type CheckTree,
  type Expect,
  type Observed,
  type ObservedTest,
  type SkillChecks,
} from "#/scripts/skill-checks.ts";
import { coveredDigest } from "#/scripts/verification-skills.ts";
import { receiptLine } from "#/scripts/pull-request-text.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
import { defaultExecute, runCommand } from "#/scripts/worktree-run.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const textCheck = join(repositoryRoot, "scripts/check-pull-request-text.ts");

async function runOneSkill({
  skill,
  checks,
  ...rest
}: Omit<Parameters<typeof runSkillsInWorktrees>[0], "skills"> & {
  skill: string;
  checks: SkillChecks;
}) {
  const [result] = await runSkillsInWorktrees({ ...rest, skills: [{ skill, checks }] });
  if (result === undefined) throw new Error("No skill result.");
  return result;
}

function memoryTree(
  files: Record<string, string>,
  untracked: ReadonlySet<string> = new Set(),
): CheckTree {
  return {
    read: (path) => files[path],
    exists: (path) => path in files || path === "apps/storybook/src",
    isTracked: (path) => path in files && !untracked.has(path),
    isVitestTestFile: (path) => /\.test\.tsx?$/.test(path),
  };
}

test(
  "validateChecks enforces proofs (b), (c), unique anchors, copy targets, diagnostic restrictions, empty filters, and e2e/TLC files",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const tree = memoryTree(
      {
        "packages/core/src/a.ts": "const x = 1;\nconst y = 1;\n",
        "packages/core/tests/a.test.ts": "test('a', () => {});",
        "apps/playground/tests/a.e2e.ts": "test('e2e', () => {});",
        "e2e.other.config.ts": "export default {};",
        "apps/storybook/fixtures/ZRound5.stories.tsx": "export const A = {};",
        "apps/storybook/fixtures/Tracked.stories.tsx": "export const B = {};",
      },
      new Set(["apps/storybook/fixtures/ZRound5.stories.tsx"]),
    );

    const invalid = skillChecks({
      run: [
        { tool: "vitest", files: ["apps/playground/tests/a.e2e.ts"], testNamePattern: "  " },
        { tool: "tlc", model: "packages/core/src/a.ts" },
        { tool: "e2e", files: ["packages/core/tests/a.test.ts"] },
        { tool: "e2e", files: ["apps/playground/tests/a.e2e.ts"], config: "e2e.missing.config.ts" },
      ],
      breaks: [
        {
          name: "duplicate anchor",
          why: "Anchor occurs twice.",
          edits: [{ file: "packages/core/src/a.ts", replace: "= 1;", with: "= 2;" }],
          steps: [
            {
              run: { tool: "vitest", files: ["packages/core/tests/a.test.ts"] },
              expect: { fail: [{ file: "packages/core/tests/other.test.ts", saying: "  " }] },
            },
          ],
        },
        {
          name: "untracked and existing copy",
          why: "Fixture is not tracked (proof b) and target already exists.",
          edits: [
            {
              file: "apps/storybook/src/ZRound5.stories.tsx",
              copy: "apps/storybook/fixtures/ZRound5.stories.tsx",
            },
            {
              file: "packages/core/src/a.ts",
              copy: "apps/storybook/fixtures/Tracked.stories.tsx",
            },
            {
              file: "apps/storybook/src",
              copy: "apps/storybook/fixtures/Tracked.stories.tsx",
            },
          ],
          steps: [
            {
              run: { tool: "check" },
              expect: { fail: [{ file: "packages/core/src/a.ts", test: "x" }], othersPass: true },
            },
            {
              run: { tool: "check" },
              expect: { pass: [{ file: "packages/core/src/a.ts", test: "x" }] },
            },
            {
              run: { tool: "e2e", files: ["apps/playground/tests/a.e2e.ts"] },
              expect: { fail: [{ file: "apps/playground/tests/a.e2e.ts", saying: "e2e" }] },
            },
            {
              run: { tool: "e2e", files: ["apps/playground/tests/a.e2e.ts"] },
              expect: { fail: [{ file: "apps/playground/tests/a.e2e.ts", test: "e2e" }] },
            },
          ],
        },
      ],
    });

    const { problems } = validateChecks("verify-demo", invalid, tree);
    expect(problems).toEqual([
      expect.stringContaining("vitest test name pattern is empty"),
      expect.stringContaining("`apps/playground/tests/a.e2e.ts` is not a Vitest test file"),
      expect.stringContaining("`packages/core/src/a.ts` is not a .tla spec"),
      expect.stringContaining("`packages/core/src/a.ts` is not a model file"),
      expect.stringContaining("`packages/core/tests/a.test.ts` is not an *.e2e.ts file"),
      expect.stringContaining("e2e config `e2e.missing.config.ts` is not a tracked file"),
      expect.stringContaining("occurred 2 times (expected exactly 1)"),
      expect.stringContaining("failure saying filter is empty"),
      expect.stringContaining(
        "failure in `packages/core/tests/other.test.ts` names no law: give `test`",
      ),
      expect.stringContaining("`packages/core/tests/other.test.ts` is not in the step's run files"),
      expect.stringContaining(
        "copy source `apps/storybook/fixtures/ZRound5.stories.tsx` is not a tracked file",
      ),
      expect.stringContaining("copy target `packages/core/src/a.ts` already exists"),
      expect.stringContaining("copy target `apps/storybook/src` already exists"),
      expect.stringContaining("othersPass is only supported for Vitest runs"),
      expect.stringContaining("failure test filter is only supported for Vitest and e2e runs"),
      expect.stringContaining("failure in `packages/core/src/a.ts` names no law: give `saying`"),
      expect.stringContaining("pass expectations are only supported for Vitest runs"),
      expect.stringContaining(
        "failure in `apps/playground/tests/a.e2e.ts` names no law: give `test`",
      ),
    ]);
  },
);

test(
  "verdictOf enforces proofs (a), (c), othersPass over the files it does not name, slowerThanMs, timeouts, collection errors and diagnostic runs",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(
      verdictOf(
        {
          pass: [{ file: "apps/storybook/src/Tabs.stories.tsx", test: "AwaitsTheCallback" }],
          printing: "Tabs's onChange",
          slowerThanMs: 500,
        },
        {
          end: { kind: "exited", code: 0 },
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

    expect(
      verdictOf(
        { fail: [{ file: "packages/core/tests/a.test.ts" }] },
        { end: { kind: "exited", code: 1 }, output: "No test files found", tests: [] },
      ),
    ).toEqual([expect.stringContaining("No failed test matched expected failure")]);

    expect(
      verdictOf(
        { fail: [{ file: "packages/core/tests/a.test.ts" }] },
        { end: { kind: "timedOut" }, output: "", tests: [] },
      ),
    ).toEqual(["The run timed out, which never counts as a holding result."]);

    expect(
      verdictOf(
        { fail: [{ file: "apps/playground/tests/a.e2e.ts" }] },
        {
          end: { kind: "infrastructureFailed" },
          diagnosticRun: true,
          output: "apps/playground/tests/a.e2e.ts: collection failed",
          tests: [],
        },
      ),
    ).toEqual([
      "The run could not start or failed in its infrastructure, which never counts as a holding result.",
    ]);

    expect(
      verdictOf(
        { fail: [{ file: "packages/core/src/a.ts", saying: "TS2322" }] },
        {
          end: { kind: "exited", code: 1 },
          diagnosticRun: true,
          output: "packages/core/src/a.ts: TS2322",
          tests: [],
        },
      ),
    ).toEqual([]);

    expect(
      verdictOf(
        { fail: [{ file: "packages/core/src/a.ts", saying: "TS2322" }] },
        {
          end: { kind: "exited", code: 1 },
          diagnosticRun: true,
          output: "other.ts: TS9999",
          tests: [],
        },
      ),
    ).toEqual([
      "Expected diagnostic output to name `packages/core/src/a.ts`.",
      "Expected diagnostic output to contain `TS2322`.",
    ]);

    const failed = (file: string, name: string): ObservedTest => ({
      file,
      name,
      state: "failed",
      messages: ["Counterexample: [1]"],
      ms: 42,
    });
    const collection: ObservedTest = {
      ...failed("packages/core/tests/b.test.ts", "the file's collection"),
      collectionError: true,
    };
    expect(
      verdictOf(
        { fail: [{ file: "packages/core/tests/a.test.ts", test: "checks a" }], othersPass: true },
        {
          end: { kind: "exited", code: 1 },
          output: "",
          tests: [failed("packages/core/tests/a.test.ts", "checks a"), collection],
        },
      ),
    ).toEqual(["The run failed in its collection, which never counts as a holding result."]);
    expect(
      verdictOf(
        { fail: [{ file: "packages/core/tests/a.test.ts", test: "checks a" }], othersPass: true },
        {
          end: { kind: "exited", code: 1 },
          output: "",
          tests: [
            failed("packages/core/tests/a.test.ts", "checks a"),
            failed("packages/core/tests/a.test.ts", "checks its neighbour"),
            failed("packages/core/tests/b.test.ts", "checks b"),
          ],
        },
      ),
    ).toEqual(["Unexpected failure in packages/core/tests/b.test.ts > checks b."]);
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
    entry.threw === undefined &&
    entry.file === file &&
    (testName === undefined || entry.name.includes(testName)) &&
    (saying === undefined || entry.messages.some((message) => message.includes(saying)))
  );
}

function modelHolds(expectation: Expect, observed: Observed): boolean {
  if (observed.end.kind !== "exited") return false;
  if ("fail" in expectation) {
    if (observed.end.code === 0) return false;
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
          !expectation.fail.some((failure) => failure.file === entry.file),
      );
      if (hasExtra) return false;
    }
    return true;
  }
  if (observed.end.code !== 0) return false;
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
      threw: fc.option(fc.constant("TypeError: Cannot read properties of undefined"), {
        nil: undefined,
      }),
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
      end: fc.constantFrom<Observed["end"]>(
        { kind: "exited", code: 0 },
        { kind: "exited", code: 1 },
        { kind: "timedOut" },
        { kind: "killed" },
        { kind: "infrastructureFailed" },
      ),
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

test(
  "an affected run with no typed skill succeeds without running checks",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const result = spawnSync(
      process.execPath,
      ["scripts/run-skill-checks.ts", "--affected", "HEAD"],
      { cwd: repositoryRoot, encoding: "utf8" },
    );

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("No affected skills with checks.ts.");

    const empty = spawnSync(process.execPath, ["scripts/run-skill-checks.ts", "--affected", ""], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });
    expect(empty.status).not.toBe(0);
  },
);

function digestOf(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

test(
  "replaceFileAtomically replaces a hardlinked file without writing its other link",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "target.txt": "original\n" }, (root) => {
      const target = join(root, "target.txt");
      const linked = join(root, "linked.txt");
      linkSync(target, linked);

      replaceFileAtomically(target, (temporary) => writeFileSync(temporary, "updated\n"));

      expect(readFileSync(target, "utf8")).toBe("updated\n");
      expect(readFileSync(linked, "utf8")).toBe("original\n");
    });
  },
);

test(
  "the runner isolates edits from the caller checkout, cleans up worktrees, controls OSECHI_PROPERTY_SEED and OSECHI_PACKAGES_BUILT, and rejects timeouts",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        "src/code.ts": "export const value = 1;\n",
        "fixtures/extra.ts": "export const extra = 2;\n",
      },
      async (directory) => {
        const git = (args: readonly string[]): string => gitInScratchRepository(directory, args);
        git(["init"]);
        git(["add", "."]);
        git(["commit", "-m", "chore: init"]);

        const originalHash = digestOf(join(directory, "src/code.ts"));
        const previousBuilt = process.env.OSECHI_PACKAGES_BUILT;
        const previousSeed = process.env.OSECHI_PROPERTY_SEED;
        process.env.OSECHI_PACKAGES_BUILT = "production";
        process.env.OSECHI_PROPERTY_SEED = "999";
        const seenSeeds: (string | undefined)[] = [];
        const seenBuilt: (string | undefined)[] = [];
        let sawEditedWorktree = false;
        let sawMutatedDependency = false;
        let sawRestoredDependency = false;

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
                  { file: "node_modules/pkg/index.js", replace: "original", with: "mutated" },
                ],
                steps: [
                  {
                    run: { tool: "vitest", files: ["tests/a.test.ts"], seed: 42 },
                    expect: {
                      fail: [{ file: "tests/a.test.ts", test: "checks value", saying: "seed=42" }],
                    },
                  },
                ],
              },
              {
                name: "see no leaked dependency mutation",
                why: "A break must start from the dependency file as HEAD installed it.",
                edits: [{ file: "src/code.ts", replace: "value = 1", with: "value = 3" }],
                steps: [
                  {
                    run: { tool: "vitest", files: ["tests/a.test.ts"], seed: 43 },
                    expect: {
                      fail: [{ file: "tests/a.test.ts", test: "checks value", saying: "seed=43" }],
                    },
                  },
                ],
              },
            ],
          });

          const result = await runOneSkill({
            repoRoot: directory,
            skill: "verify-scratch",
            checks,
            mode: "all",
            execute: (run, worktree, env) => {
              seenSeeds.push(env.OSECHI_PROPERTY_SEED);
              seenBuilt.push(env.OSECHI_PACKAGES_BUILT);
              if (run.tool === "vitest" && run.seed === undefined) {
                mkdirSync(join(worktree, "node_modules/pkg-real"), { recursive: true });
                mkdirSync(join(worktree, "node_modules/pkg"), { recursive: true });
                writeFileSync(join(worktree, "node_modules/pkg-real/index.js"), "original\n");
                symlinkSync("../pkg-real/index.js", join(worktree, "node_modules/pkg/index.js"));
                return { end: { kind: "exited", code: 0 }, output: "", tests: [] };
              }
              const dependency = readFileSync(
                join(worktree, "node_modules/pkg-real/index.js"),
                "utf8",
              );
              if (env.OSECHI_PROPERTY_SEED === "42") {
                sawEditedWorktree =
                  readFileSync(join(worktree, "src/code.ts"), "utf8").includes("value = 2") &&
                  existsSync(join(worktree, "src/copied.ts"));
                sawMutatedDependency = dependency.includes("mutated");
              }
              if (env.OSECHI_PROPERTY_SEED === "43") {
                sawRestoredDependency = dependency === "original\n";
              }
              const failed = env.OSECHI_PROPERTY_SEED === "42" || env.OSECHI_PROPERTY_SEED === "43";
              const message =
                env.OSECHI_PROPERTY_SEED === "43" && !sawRestoredDependency
                  ? "mutation remained"
                  : `seed=${env.OSECHI_PROPERTY_SEED}`;
              return {
                end: { kind: "exited", code: failed ? 1 : 0 },
                output: "",
                tests: [
                  {
                    file: "tests/a.test.ts",
                    name: "checks value",
                    state: failed ? "failed" : "passed",
                    messages: failed ? [message] : [],
                    ms: 5,
                  },
                ],
              };
            },
          });

          expect(result.ok, result.problems.join("\n")).toBe(true);
          expect(sawEditedWorktree).toBe(true);
          expect(sawMutatedDependency).toBe(true);
          expect(sawRestoredDependency).toBe(true);
          expect(seenSeeds).toEqual([undefined, "42", "43"]);
          expect(seenBuilt).toEqual([undefined, undefined, undefined]);

          expect(git(["status", "--porcelain"]).trim()).toBe("");
          expect(git(["worktree", "list", "--porcelain"]).match(/^worktree /gm)).toHaveLength(1);
          expect(digestOf(join(directory, "src/code.ts"))).toBe(originalHash);
          expect(existsSync(join(directory, "src/copied.ts"))).toBe(false);

          const repoTree = repositoryTree(directory);
          expect(repoTree.read("")).toBeUndefined();
          expect(repoTree.read("src")).toBeUndefined();
          expect(repoTree.isVitestTestFile("apps/storybook/src/Tabs.stories.tsx")).toBe(true);
          expect(repoTree.isVitestTestFile("apps/playground/tests/a.e2e.ts")).toBe(false);

          const timedOutResult = await runOneSkill({
            repoRoot: directory,
            skill: "verify-scratch",
            checks: skillChecks({
              run: [],
              breaks: [
                {
                  name: "time out",
                  why: "A killed run never counts as proof.",
                  edits: [{ file: "src/code.ts", replace: "value = 1", with: "value = 2" }],
                  steps: [
                    {
                      run: { tool: "vitest", files: ["tests/a.test.ts"] },
                      expect: { fail: [{ file: "tests/a.test.ts", test: "checks value" }] },
                    },
                  ],
                },
              ],
            }),
            mode: "breaks",
            execute: () => ({ end: { kind: "timedOut" }, output: "", tests: [] }),
          });
          expect(timedOutResult.ok).toBe(false);
          expect(timedOutResult.problems[0]).toContain("The run timed out, which never counts");
        } finally {
          if (previousBuilt === undefined) delete process.env.OSECHI_PACKAGES_BUILT;
          else process.env.OSECHI_PACKAGES_BUILT = previousBuilt;
          if (previousSeed === undefined) delete process.env.OSECHI_PROPERTY_SEED;
          else process.env.OSECHI_PROPERTY_SEED = previousSeed;
        }
      },
    );
  },
);

test(
  "the runner passes a Vitest test-name filter to vp",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const fakeVp = `#!/bin/sh
{
  for arg do printf '%s\\n' "$arg"; done
} > "$OSECHI_FAKE_VP_ARGS"
printf '[]' > "$OSECHI_OBSERVED_TESTS"
`;
    await inTemporaryTree(
      {
        "tests/a.test.ts": "test('a', () => {});\n",
        "node_modules/.bin/vp": fakeVp,
      },
      async (directory) => {
        chmodSync(join(directory, "node_modules/.bin/vp"), 0o755);
        const git = (args: readonly string[]): string => gitInScratchRepository(directory, args);
        git(["init"]);
        git(["add", "-f", "."]);
        git(["commit", "-m", "chore: init"]);
        const argsFile = join(directory, "vp-args.txt");
        const previousArgsFile = process.env.OSECHI_FAKE_VP_ARGS;
        process.env.OSECHI_FAKE_VP_ARGS = argsFile;
        try {
          const result = await runOneSkill({
            repoRoot: directory,
            skill: "verify-scratch",
            checks: skillChecks({
              run: [
                {
                  tool: "vitest",
                  files: ["tests/a.test.ts"],
                  testNamePattern: "in Held,",
                },
              ],
              breaks: [],
            }),
            mode: "run",
          });

          expect(result.ok, result.problems.join("\n")).toBe(true);
          const args = readFileSync(argsFile, "utf8").split("\n");
          expect(args[args.indexOf("--testNamePattern") + 1]).toBe("in Held,");
        } finally {
          if (previousArgsFile === undefined) delete process.env.OSECHI_FAKE_VP_ARGS;
          else process.env.OSECHI_FAKE_VP_ARGS = previousArgsFile;
        }
      },
    );
  },
);

test(
  "a failed quick run says why it failed, names each test that failed and prints the end of its output",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const observed = (name: string, state: string, messages: readonly string[]) => ({
      file: "tests/a.test.ts",
      name,
      state,
      messages,
      ms: 1,
    });
    const addsFails = observed("a adds", "failed", [
      "AssertionError: expected 1 to be 2\n    at a.test.ts:3:5",
    ]);
    const report = JSON.stringify([
      addsFails,
      addsFails,
      observed("a subtracts", "passed", []),
      observed("a divides", "failed", []),
    ]);
    const standIn = `#!/bin/sh
if [ "$1" = exec ]; then echo "checking the model"; kill -KILL $$; fi
if [ "$1" = test ]; then
  printf '%s' '${report}' > "$OSECHI_OBSERVED_TESTS"
  exit 1
fi
i=1
while [ $i -le 25 ]; do echo "line $i"; i=$((i + 1)); done
echo "a.ts: TS2322" >&2
exit 1
`;
    await inTemporaryTree({ "node_modules/.bin/vp": standIn }, async (directory) => {
      chmodSync(join(directory, "node_modules/.bin/vp"), 0o755);
      const git = (args: readonly string[]): string => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "-f", "."]);
      git(["commit", "-m", "chore: init"]);

      const result = await runOneSkill({
        repoRoot: directory,
        skill: "verify-scratch",
        checks: skillChecks({
          run: [
            { tool: "check" },
            { tool: "tlc", model: "formal/A.tla" },
            { tool: "vitest", files: ["tests/a.test.ts"] },
          ],
          breaks: [],
        }),
        mode: "run",
      });

      const lastLines = Array.from({ length: 19 }, (_, index) => `  line ${index + 7}`);
      expect(result.problems).toEqual([
        `verify-scratch quick run 1 exited 1.\nThe end of its output:\n${[...lastLines, "  a.ts: TS2322"].join("\n")}`,
        "verify-scratch quick run 2 was killed by a signal.\nThe end of its output:\n  checking the model",
        "verify-scratch quick run 3 exited 1.\nThese tests failed:\n  tests/a.test.ts > a adds: AssertionError: expected 1 to be 2\n  tests/a.test.ts > a divides",
      ]);
    });
  },
);

test(
  "runCommand kills a timed-out command's process group",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({}, async (root) => {
      writeFileSync(
        join(root, "child.sh"),
        `${process.execPath} -e 'setTimeout(() => undefined, 10000)' &\necho $! > "$1"\nwait\n`,
      );
      const pidFile = join(root, "child.pid");
      const started = Date.now();
      const result = await runCommand("sh", [join(root, "child.sh"), pidFile], root, {}, 100);

      expect(result.end).toEqual({ kind: "timedOut" });
      expect(Date.now() - started).toBeLessThan(2_000);
      const pid = Number(readFileSync(pidFile, "utf8"));
      const alive = () => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      };
      for (let attempt = 0; attempt < 20 && alive(); attempt += 1) {
        await new Promise((resolvePromise) => setTimeout(resolvePromise, 25));
      }
      expect(alive()).toBe(false);
    });
  },
);

test(
  "runCommand kills a command's process group when interrupted",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({}, async (root) => {
      writeFileSync(
        join(root, "child.sh"),
        `${process.execPath} -e 'setTimeout(() => undefined, 10000)' &\necho $! > "$1"\nwait\n`,
      );
      const pidFile = join(root, "child.pid");
      const runnerUrl = pathToFileURL(join(repositoryRoot, "scripts/worktree-run.ts")).href;
      const helper = spawn(
        process.execPath,
        [
          "--input-type=module",
          "--eval",
          `const { runCommand } = await import(${JSON.stringify(runnerUrl)});\nconst running = runCommand("sh", [process.argv[1], process.argv[2]], process.cwd(), {}, 30000);\nsetTimeout(() => process.kill(process.pid, "SIGINT"), 50);\nawait running;`,
          join(root, "child.sh"),
          pidFile,
        ],
        { stdio: ["ignore", "ignore", "pipe"] },
      );
      const errors: Buffer[] = [];
      helper.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
      await new Promise((resolvePromise) => helper.on("close", resolvePromise));

      const pid = Number(readFileSync(pidFile, "utf8"));
      const alive = () => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      };
      for (let attempt = 0; attempt < 20 && alive(); attempt += 1) {
        await new Promise((resolvePromise) => setTimeout(resolvePromise, 25));
      }
      expect(alive(), Buffer.concat(errors).toString("utf8")).toBe(false);
    });
  },
);

test(
  "an e2e run names a build or a run killed by a signal as killed, and one that cannot start, a build that fails or an e2e exit other than 0 or 1 as a failure in its infrastructure",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        "node_modules/.bin/vp": `#!/bin/sh
if [ "$2" = --cache ]; then outcome=$BUILD; else outcome=$E2E; fi
if [ "$outcome" = kill ]; then kill -KILL $$; fi
if [ "$outcome" = unrunnable ]; then chmod -x "$0"; exit 0; fi
exit "$outcome"
`,
      },
      async (root) => {
        const standIn = join(root, "node_modules/.bin/vp");
        chmodSync(standIn, 0o755);
        const failureOf = async (build: string, e2e: string) => {
          const { end } = await defaultExecute(
            { tool: "e2e", files: ["apps/playground/tests/a.e2e.ts"] },
            root,
            { BUILD: build, E2E: e2e },
          );
          return describeEnd(end);
        };

        expect(await failureOf("kill", "0")).toBe("was killed by a signal");
        expect(await failureOf("0", "kill")).toBe("was killed by a signal");
        expect(await failureOf("1", "0")).toBe("could not start or failed in its infrastructure");
        expect(await failureOf("0", "2")).toBe("could not start or failed in its infrastructure");
        expect(await failureOf("0", "1")).toBe("exited 1");
        expect(await failureOf("unrunnable", "0")).toBe(
          "could not start or failed in its infrastructure",
        );
        chmodSync(standIn, 0o644);
        expect(await failureOf("0", "0")).toBe("could not start or failed in its infrastructure");
      },
    );
  },
);

test(
  "the story lists of the check skills hold the tracked stories only, so an untracked story never stops their runs",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        "apps/storybook/src/Button.stories.tsx": "export default {};\n",
        "apps/storybook/src/nested/Card.stories.tsx": "export default {};\n",
        "apps/storybook/src/Button.tsx": "export {};\n",
      },
      (root) => {
        gitInScratchRepository(root, ["init", "--quiet"]);
        gitInScratchRepository(root, ["add", "--all"]);
        writeFileSync(join(root, "apps/storybook/src/Badge.stories.tsx"), "export default {};\n");

        expect(trackedStories(root)).toEqual([
          "apps/storybook/src/Button.stories.tsx",
          "apps/storybook/src/nested/Card.stories.tsx",
        ]);
      },
    );
  },
);

test(
  "a file a check skill's checks.ts runs, such as a new story its derived list takes in, selects the skill and changes the digest its receipt names and the text check owes, and a file none covers or runs does neither",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const storySkills = ["verify-color-scheme", "verify-story-contract"];
    const skill = (name: string) => ({
      [`.agents/skills/${name}/SKILL.md`]: `# ${name}

| Covered code | What it assumes |
| --- | --- |
| \`packages/core/src/color-scheme.ts\` | It holds. |
`,
      [`.agents/skills/${name}/checks.ts`]: `import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const stories = execFileSync("git", ["ls-files", "apps/storybook/src"], { cwd: root, encoding: "utf8" })
  .split("\\n")
  .filter((file) => file.endsWith(".stories.tsx"));

export default { run: [{ tool: "vitest", files: stories }], breaks: [] };
`,
    });
    await inTemporaryTree(
      {
        ...Object.assign({}, ...storySkills.map(skill)),
        "apps/storybook/src/Button.stories.tsx": "export default {};\n",
        "packages/core/src/color-scheme.ts": "export const scheme = 1;\n",
        "README.md": "# Scratch\n",
        [workspaceFile]: "catalog: {}\n",
      },
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const receiptProblems = (receipts: string) => {
          writeFileSync(
            join(root, ".git/pull-request.md"),
            `test: change the stories\n\n## Verification\n\n${receiptLine}${receipts}\n`,
          );
          const { stderr } = spawnSync(
            process.execPath,
            [textCheck, "--file", join(root, ".git/pull-request.md"), "--base", "main"],
            { cwd: root, encoding: "utf8", env: { ...process.env, OSECHI_PRIVATE_TERMS: "" } },
          );
          return stderr.split("\n").filter((line) => line.includes("receipt"));
        };
        git("init", "--quiet", "--initial-branch=main");
        git("add", "--all");
        git("commit", "--quiet", "--message=add the skills");
        git("update-ref", "refs/remotes/origin/main", "main");

        git("switch", "--quiet", "--create", "story");
        writeFileSync(join(root, "apps/storybook/src/Badge.stories.tsx"), "export default {};\n");
        git("add", "--all");
        git("commit", "--quiet", "--message=add a story");
        expect(await affectedSkills(root, "main")).toEqual(storySkills);
        expect(receiptProblems("")).toEqual(
          storySkills.map((name) => expect.stringContaining(`${name} owes a skill-check receipt`)),
        );
        const receipts = await Promise.all(
          storySkills.map(
            async (name) => (await receiptOfSkillRun(root, name, "all", true)).receipt,
          ),
        );
        expect(receiptProblems(receipts.join(", "))).toEqual([]);

        git("switch", "--quiet", "--create", "readme", "main");
        writeFileSync(join(root, "README.md"), "# Scratch, changed\n");
        git("commit", "--quiet", "--all", "--message=change the readme");
        expect(await affectedSkills(root, "main")).toEqual([]);
        expect(receiptProblems("")).toEqual([]);
      },
    );
  },
);

test(
  "affected skill selection plans a skill whose checks.ts runs an e2e file under a changed config",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const configs = {
      "verify-primitives": "e2e.dev.config.ts",
      "verify-story-contract": "e2e.storybook.config.ts",
    };
    await inTemporaryTree(
      Object.assign(
        {},
        ...Object.entries(configs).map(([name, config]) => ({
          [`.agents/skills/${name}/SKILL.md`]: `# ${name}

| Covered code | What it assumes |
| --- | --- |
| \`src/${name}.ts\` | It holds. |
`,
          [`.agents/skills/${name}/checks.ts`]: `export default {
  run: [],
  breaks: [{ steps: [{ run: { tool: "e2e", files: ["tests/${name}.e2e.ts"], config: "${config}" } }] }],
};
`,
          [config]: "export default {};\n",
        })),
      ),
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        git("init", "--quiet", "--initial-branch=main");
        git("add", "--all");
        git("commit", "--quiet", "--message=add the skills");

        for (const [name, config] of Object.entries(configs)) {
          git("switch", "--quiet", "--create", name, "main");
          writeFileSync(join(root, config), "export default { workers: 1 };\n");
          git("commit", "--quiet", "--all", `--message=change ${config}`);
          expect(await affectedSkills(root, "main")).toEqual([name]);
        }
      },
    );
  },
);

test(
  "affected skill selection ignores a covered change only the base made",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        ".agents/skills/verify-x/SKILL.md": `# Verify x

| Covered code | What it assumes |
| --- | --- |
| \`src\` | It holds. |
`,
        ".agents/skills/verify-x/checks.ts": "export default { run: [], breaks: [] };\n",
        "src/index.ts": "export const x = 1;\n",
      },
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const commit = (message: string) => {
          git("add", "--all");
          git("commit", "--quiet", `--message=${message}`);
        };
        git("init", "--quiet", "--initial-branch=main");
        commit("add the skill");
        git("switch", "--quiet", "--create", "topic");
        git("switch", "--quiet", "main");
        writeFileSync(join(root, "src/index.ts"), "export const x = 2;\n");
        commit("change covered code only on the base");
        git("switch", "--quiet", "topic");

        expect(await affectedSkills(root, "main")).toEqual([]);
      },
    );
  },
);

test(
  "affected skill selection follows covered globs, including a deleted match",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        ".agents/skills/verify-formal-tabs/SKILL.md": `# Verify formal tabs

| Covered code | What it assumes |
| --- | --- |
| \`packages/core/src/Tabs*.tsx\` | It holds. |
`,
        ".agents/skills/verify-formal-tabs/checks.ts": "export default { run: [], breaks: [] };\n",
        "packages/core/src/Tabs.tsx": "export const tabs = 1;\n",
      },
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const commit = (message: string) => {
          git("add", "--all");
          git("commit", "--quiet", `--message=${message}`);
        };
        git("init", "--quiet", "--initial-branch=main");
        commit("add the skill");
        git("switch", "--quiet", "--create", "topic");

        writeFileSync(join(root, "packages/core/src/Tabs.tsx"), "export const tabs = 2;\n");
        commit("change a globbed component");
        expect(await affectedSkills(root, "main")).toEqual(["verify-formal-tabs"]);

        git("rm", "--quiet", "packages/core/src/Tabs.tsx");
        commit("delete a globbed component");
        expect(await affectedSkills(root, "main")).toEqual(["verify-formal-tabs"]);
      },
    );
  },
);

test(
  "affected skill selection plans a skill whose covered file is renamed away",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        ".agents/skills/verify-formal-tabs/SKILL.md": `# Verify formal tabs

| Covered code | What it assumes |
| --- | --- |
| \`packages/core/src/Tabs*.tsx\` | It holds. |
`,
        ".agents/skills/verify-formal-tabs/checks.ts": "export default { run: [], breaks: [] };\n",
        "packages/core/src/Tabs.tsx": "export const tabs = 1;\n",
      },
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        git("init", "--quiet", "--initial-branch=main");
        git("add", "--all");
        git("commit", "--quiet", "--message=add the skill");
        git("switch", "--quiet", "--create", "topic");

        git("mv", "packages/core/src/Tabs.tsx", "packages/core/src/tab-list.tsx");
        git("commit", "--quiet", "--message=rename the covered component");
        expect(await affectedSkills(root, "main")).toEqual(["verify-formal-tabs"]);
      },
    );
  },
);

test(
  "affected skill selection plans a skill whose covered table changes, since the receipt digest hashes the table",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        ".agents/skills/verify-formal-tabs/SKILL.md": `# Verify formal tabs

| Covered code | What it assumes |
| --- | --- |
| \`packages/core/src/Tabs*.tsx\` | It holds. |
`,
        ".agents/skills/verify-formal-tabs/checks.ts": "export default { run: [], breaks: [] };\n",
        "packages/core/src/Tabs.tsx": "export const tabs = 1;\n",
        "packages/core/src/Other.tsx": "export const other = 1;\n",
      },
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        git("init", "--quiet", "--initial-branch=main");
        git("add", "--all");
        git("commit", "--quiet", "--message=add the skill");
        git("switch", "--quiet", "--create", "topic");

        writeFileSync(
          join(root, ".agents/skills/verify-formal-tabs/SKILL.md"),
          `# Verify formal tabs

| Covered code | What it assumes |
| --- | --- |
| \`packages/core/src/Tabs*.tsx\` | It holds. |
| \`packages/core/src/Other.tsx\` | It holds. |
`,
        );
        git("add", "--all");
        git("commit", "--quiet", "--message=cover another file");
        expect(await affectedSkills(root, "main")).toEqual(["verify-formal-tabs"]);
      },
    );
  },
);

test(
  "the runner refuses a jobs count that is not a positive integer",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const run = spawnSync(process.execPath, ["scripts/run-skill-checks.ts", "--jobs", "0"], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });

    expect(run.status).not.toBe(0);
    expect(`${run.stdout}${run.stderr}`).toContain("--jobs requires a positive integer");
  },
);

test(
  "a failed run writes its whole report through a pipe nobody reads yet before it exits 1",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "checks.ts": "export const notDefault = 1;\n" }, async (root) => {
      const skill = relative(join(repositoryRoot, ".agents/skills"), root);
      const skills = Array.from({ length: 8000 }, () => skill);
      const run = spawn(process.execPath, ["scripts/run-skill-checks.ts", ...skills], {
        cwd: repositoryRoot,
        stdio: ["ignore", "ignore", "pipe"],
      });
      const chunks: Buffer[] = [];
      run.stderr.on("data", (chunk: Buffer) => chunks.push(chunk));
      run.stderr.pause();
      await Promise.race([
        new Promise((resolvePromise) => run.on("exit", resolvePromise)),
        new Promise((resolvePromise) => setTimeout(resolvePromise, 5000)),
      ]);
      run.stderr.resume();
      const status = await new Promise((resolvePromise) => run.on("close", resolvePromise));
      const report = Buffer.concat(chunks).toString("utf8");

      expect(report.match(/has no default export\./g)?.length).toBe(skills.length);
      expect(status).toBe(1);
    });
  },
);

test(
  "a covered digest names the same object ids in any order and changes when one object changes",
  { tags: ["rule:skill-checks-data-runner"] },
  async (context) => {
    const path = fc.stringMatching(/^src(\/[a-z][a-z0-9-]*){1,3}$/);
    const objectId = fc.stringMatching(/^[0-9a-f]{8,40}$/);
    await assertProperty(
      context,
      fc.property(
        fc.uniqueArray(fc.tuple(path, objectId), { minLength: 1, maxLength: 12 }),
        (entries) => {
          const ids = new Map<string, string>(entries);
          const at = (name: string) => ids.get(name);
          const paths = entries.map(([name]) => name);
          const forward = coveredDigest(paths, at);
          const reversed = coveredDigest([...paths].reverse(), at);
          expect(reversed).toBe(forward);
          expect(forward).toMatch(/^[0-9a-f]{12}$/);
          const [first, id] = entries[0] ?? ["", ""];
          const changed = new Map<string, string>(entries);
          changed.set(first, `${id}0`);
          expect(coveredDigest(paths, (name) => changed.get(name))).not.toBe(forward);
        },
      ),
      { numRuns: 50 },
    );
  },
);

test(
  "a successful break run receipts HEAD's covered tree, including checks.ts, and refuses a dirty covered path",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        ".agents/skills/verify-x/SKILL.md": `# Verify x

| Covered code | What it assumes |
| --- | --- |
| \`src\` | It holds. |

Last confirmed against commit \`0000000\`. Run \`git diff 0000000 -- src\`. Move it forward.
`,
        ".agents/skills/verify-x/checks.ts": "export default { run: [], breaks: [] };\n",
        "src/a.ts": "export const a = 1;\n",
      },
      async (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const commit = (message: string) => {
          git("add", "--all");
          git("commit", "--quiet", `--message=${message}`);
        };
        git("init", "--quiet", "--initial-branch=main");
        commit("add the skill");

        const first = await receiptOfSkillRun(root, "verify-x", "all", true);
        expect(first.problem).toBeUndefined();
        expect(first.receipt).toMatch(/^verify-x [0-9a-f]{12}$/);
        expect((await receiptOfSkillRun(root, "verify-x", "run", true)).receipt).toBeUndefined();
        expect((await receiptOfSkillRun(root, "verify-x", "all", false)).receipt).toBeUndefined();

        writeFileSync(
          join(root, ".agents/skills/verify-x/checks.ts"),
          "export default { run: [], breaks: [] } as const;\n",
        );
        commit("change only the checks");
        const second = await receiptOfSkillRun(root, "verify-x", "all", true);
        expect(second.receipt).toMatch(/^verify-x [0-9a-f]{12}$/);
        expect(second.receipt).not.toBe(first.receipt);

        writeFileSync(join(root, "src/a.ts"), "export const a = 2;\n");
        commit("change a covered file");
        expect((await receiptOfSkillRun(root, "verify-x", "all", true)).receipt).not.toBe(
          second.receipt,
        );

        mkdirSync(dirname(join(root, "src/dirty.ts")), { recursive: true });
        writeFileSync(join(root, "src/dirty.ts"), "export const dirty = true;\n");
        expect((await receiptOfSkillRun(root, "verify-x", "all", true)).receipt).toBeUndefined();
        expect((await receiptOfSkillRun(root, "verify-x", "all", true)).problem).toContain(
          "covered path is dirty",
        );
      },
    );
  },
);
