import { join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { testFiles } from "#/scripts/fixes-carry-tests.ts";
import { descendants, parseAll, parseText, ts } from "#/scripts/syntax.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const runners = new Set(["execFileSync", "execFile", "spawn", "spawnSync", "exec", "execSync"]);
const scriptFile = /\.[cm]?[jt]sx?$/;
const useTheHelpers =
  "run git through runInScratchRepository or gitInScratchRepository of tests/support/git.ts in a scratch repository, or through scripts/git.ts in the repository itself";

function runnerNameOf(callee: ts.Expression): string | undefined {
  if (ts.isIdentifier(callee)) return callee.text;
  if (ts.isPropertyAccessExpression(callee)) return callee.name.text;
  return undefined;
}

function startsGit(call: ts.CallExpression): boolean {
  const name = runnerNameOf(call.expression);
  const [program] = call.arguments;
  if (name === undefined || !runners.has(name) || program === undefined) return false;
  if (!ts.isStringLiteralLikeNode(program)) return false;
  return program.text === "git" || program.text.startsWith("git ");
}

function gitRunsIn(source: ts.SourceFile, file: string): string[] {
  return descendants(source)
    .filter((node): node is ts.CallExpression => ts.isCallExpression(node) && startsGit(node))
    .map((call) => {
      const line = source.getLineAndCharacterOfPosition(call.getStart()).line + 1;
      return `${file}:${line}: starts git itself; ${useTheHelpers}.`;
    });
}

const testsAndTheirSupport = trackedFiles().filter(
  (file) =>
    scriptFile.test(file) && (matchesGlob(file, testFiles) || matchesGlob(file, "**/tests/**")),
);

test(
  "no test or test support file starts git itself: it runs git through the scratch-repository runner or scripts/git.ts",
  { tags: ["rule:test-runs-git-helpers"] },
  () => {
    expect(testsAndTheirSupport).toContain("tests/support/git.ts");
    expect(
      parseAll(testsAndTheirSupport.map((file) => join(repositoryRoot, file))).flatMap(
        (source, index) => gitRunsIn(source, testsAndTheirSupport[index] ?? ""),
      ),
    ).toEqual([]);
  },
);

const imports =
  'import * as childProcess from "node:child_process";\nimport { exec, execFile, execFileSync, execSync, spawn, spawnSync } from "node:child_process";\n';

test.for([
  ["spawnSync", 'spawnSync("git", ["ls-files"]);'],
  ["spawn", 'spawn("git", ["log"]);'],
  ["execFileSync", 'execFileSync("git", ["ls-files", "-z"], { cwd: "." });'],
  ["execFile", "execFile(`git`, [`status`]);"],
  ["a namespace import", 'childProcess.spawnSync("git", ["grep", "x"]);'],
  ["a shell command", 'execSync("git ls-files");'],
  ["a shell command through exec", 'exec("git status --porcelain");'],
])("the rule refuses git started through %s", ([, code]) => {
  expect(gitRunsIn(parseText(`${imports}${code}\n`, ".ts"), "fixture.ts")).toHaveLength(1);
});

test("the rule passes a run of another program and a git run through the helpers", () => {
  const code = `${imports}import { gitRun } from "#/scripts/git.ts";\nspawnSync(process.execPath, ["-e", "1"]);\nspawnSync("gitleaks", []);\ngitRun(["status"]);\n`;

  expect(gitRunsIn(parseText(code, ".ts"), "fixture.ts")).toEqual([]);
});
