import { basename, join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { testFiles } from "#/scripts/fixes-carry-tests.ts";
import { descendants, importsOf, parseAll, parseText, ts, unwrapped } from "#/scripts/syntax.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const runners = new Set(["execFileSync", "execFile", "spawn", "spawnSync", "exec", "execSync"]);
const childProcess = new Set(["node:child_process", "child_process"]);
const shellSeparators = /&&|\|\||[;&|\n]/;
const leadingAssignments = /^(?:[A-Za-z_]\w*=\S*\s+)*/;
const scriptFile = /\.[cm]?[jt]sx?$/;
const useTheHelpers =
  "run git through runInScratchRepository or gitInScratchRepository of tests/support/git.ts in a scratch repository, or through scripts/git.ts in the repository itself";

type ChildProcessNames = { runners: Set<string>; namespaces: Set<string> };

function childProcessNamesIn(source: ts.SourceFile): ChildProcessNames {
  const imported = importsOf(source).filter(({ specifier }) => childProcess.has(specifier));
  return {
    runners: new Set(
      imported.flatMap(({ names }) =>
        names.filter(({ imported: name }) => runners.has(name)).map(({ local }) => local),
      ),
    ),
    namespaces: new Set(
      imported.flatMap(({ node }) => {
        const clause = node.importClause;
        const bindings = clause?.namedBindings;
        return [
          clause?.name?.text,
          bindings && ts.isNamespaceImport(bindings) ? bindings.name.text : undefined,
        ].filter((name) => name !== undefined);
      }),
    ),
  };
}

function calleeOf(expression: ts.Expression): ts.Expression {
  const bare = unwrapped(expression);
  return ts.isBinaryExpression(bare) && bare.operatorToken.kind === ts.SyntaxKind.CommaToken
    ? calleeOf(bare.right)
    : bare;
}

function memberOf(callee: ts.Expression): { receiver: ts.Expression; name: string } | undefined {
  if (ts.isPropertyAccessExpression(callee)) {
    return { receiver: callee.expression, name: callee.name.text };
  }
  if (
    ts.isElementAccessExpression(callee) &&
    ts.isStringLiteralLikeNode(callee.argumentExpression)
  ) {
    return { receiver: callee.expression, name: callee.argumentExpression.text };
  }
  return undefined;
}

function isRunner(names: ChildProcessNames, expression: ts.Expression): boolean {
  const callee = calleeOf(expression);
  if (ts.isIdentifier(callee)) return names.runners.has(callee.text);
  const member = memberOf(callee);
  if (member === undefined || !runners.has(member.name)) return false;
  const receiver = calleeOf(member.receiver);
  return ts.isIdentifier(receiver) && names.namespaces.has(receiver.text);
}

function namesGit(command: string): boolean {
  return command.split(shellSeparators).some((segment) => {
    const [program = ""] = segment.trim().replace(leadingAssignments, "").split(/\s/);
    return basename(program) === "git";
  });
}

function startsGit(names: ChildProcessNames, call: ts.CallExpression): boolean {
  const [program] = call.arguments;
  if (!isRunner(names, call.expression) || program === undefined) return false;
  return ts.isStringLiteralLikeNode(program) && namesGit(program.text);
}

function gitRunsIn(source: ts.SourceFile, file: string): string[] {
  const names = childProcessNamesIn(source);
  return descendants(source)
    .filter(
      (node): node is ts.CallExpression => ts.isCallExpression(node) && startsGit(names, node),
    )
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
  ["an element access", 'childProcess["spawnSync"]("git", ["status"]);'],
  ["a comma expression", '(0, spawnSync)("git", ["status"]);'],
  ["an absolute path", 'spawnSync("/usr/bin/git", ["status"]);'],
  ["a shell command after an assignment", 'execSync("GIT_DIR=x git status");'],
  ["a shell command after another", 'execSync("cd x && git status");'],
  ["a shell command split by a tab", 'execSync("git\\tstatus");'],
  [
    "a renamed import",
    'import { spawnSync as run } from "node:child_process";\nrun("git", ["status"]);',
  ],
])("the rule refuses git started through %s", ([, code]) => {
  expect(gitRunsIn(parseText(`${imports}${code}\n`, ".ts"), "fixture.ts")).toHaveLength(1);
});

test("the rule passes a run of another program and a git run through the helpers", () => {
  const code = `${imports}import { gitRun } from "#/scripts/git.ts";\nspawnSync(process.execPath, ["-e", "1"]);\nspawnSync("gitleaks", []);\nexecSync("echo git && ls");\ngitRun(["status"]);\n`;

  expect(gitRunsIn(parseText(code, ".ts"), "fixture.ts")).toEqual([]);
});

test.for([
  ["a regular expression", 'expect(/^git (\\w+)/.exec("git status")?.[1]).toBe("status");'],
  ["another module's runner", 'import { vp } from "./vp.ts";\nvp.exec("git status");'],
])("the rule passes a call that only shares a runner's name: %s", ([, code]) => {
  expect(gitRunsIn(parseText(`${imports}${code}\n`, ".ts"), "fixture.ts")).toEqual([]);
});

const scriptsThatStartGit = trackedFiles().filter(
  (file) => scriptFile.test(file) && file.startsWith("scripts/") && file !== "scripts/git.ts",
);

test(
  "no script but scripts/git.ts starts git itself: it runs git through git, gitRun, gitRunBytes or gitFailure of scripts/git.ts",
  { tags: ["rule:scripts-run-git-helpers"] },
  () => {
    expect(scriptsThatStartGit.length).toBeGreaterThan(0);
    expect(
      parseAll(scriptsThatStartGit.map((file) => join(repositoryRoot, file))).flatMap(
        (source, index) => gitRunsIn(source, scriptsThatStartGit[index] ?? ""),
      ),
    ).toEqual([]);
  },
);

function namesGh(command: string): boolean {
  return command.split(shellSeparators).some((segment) => {
    const [program = ""] = segment.trim().replace(leadingAssignments, "").split(/\s/);
    return basename(program) === "gh";
  });
}

function startsGh(names: ChildProcessNames, call: ts.CallExpression): boolean {
  const [program] = call.arguments;
  if (!isRunner(names, call.expression) || program === undefined) return false;
  return ts.isStringLiteralLikeNode(program) && namesGh(program.text);
}

function ghRunsIn(source: ts.SourceFile, file: string): string[] {
  const names = childProcessNamesIn(source);
  return descendants(source)
    .filter((node): node is ts.CallExpression => ts.isCallExpression(node) && startsGh(names, node))
    .map((call) => {
      const line = source.getLineAndCharacterOfPosition(call.getStart()).line + 1;
      return `${file}:${line}: starts gh itself; run gh api through ghApiText or ghApiJson of scripts/github-api.ts.`;
    });
}

const scriptsThatStartGh = trackedFiles().filter(
  (file) =>
    scriptFile.test(file) && file.startsWith("scripts/") && file !== "scripts/github-api.ts",
);

test(
  "no script but scripts/github-api.ts starts gh itself: it runs gh api through ghApiText or ghApiJson of scripts/github-api.ts",
  { tags: ["rule:scripts-run-gh-helpers"] },
  () => {
    expect(scriptsThatStartGh.length).toBeGreaterThan(0);
    expect(
      parseAll(scriptsThatStartGh.map((file) => join(repositoryRoot, file))).flatMap(
        (source, index) => ghRunsIn(source, scriptsThatStartGh[index] ?? ""),
      ),
    ).toEqual([]);
  },
);
