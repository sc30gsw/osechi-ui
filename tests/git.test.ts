import { spawnSync } from "node:child_process";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const gitModule = join(repositoryRoot, "scripts/git.ts");
const realGit = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();

function withStubGit(root: string, script: string): NodeJS.ProcessEnv {
  const git = join(root, "bin/git");
  writeFileSync(git, `#!/bin/sh\n${script}\n`);
  chmodSync(git, 0o755);
  return {
    ...process.env,
    PATH: `${join(root, "bin")}:${process.env.PATH}`,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
  };
}

function runInNode(root: string, code: string, env: NodeJS.ProcessEnv): string {
  const run = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `const git = await import(${JSON.stringify(gitModule)});\n${code}`,
    ],
    { cwd: join(root, "repository"), encoding: "utf8", env },
  );
  expect(run.stderr).toBe("");
  return run.stdout;
}

test("commitsBetween runs git as often for five commits as for one", async () => {
  await inTemporaryTree({ "bin/.keep": "", "repository/a.ts": "a\n" }, (root) => {
    const repository = join(root, "repository");
    const git = (...args: string[]) => gitInScratchRepository(repository, args).trim();
    git("init", "--quiet", "--initial-branch=main");
    git("add", ".");
    git("commit", "--quiet", "--message=base");
    for (const index of [1, 2, 3, 4, 5]) {
      writeFileSync(join(repository, "a.ts"), `${index}\n`);
      git("commit", "--quiet", "--all", `--message=change ${index}`);
    }
    const calls = join(root, "calls");
    const env = withStubGit(root, `echo run >> "${calls}"\nexec "${realGit}" "$@"`);
    const runsFor = (base: string) => {
      writeFileSync(calls, "");
      const subjects = runInNode(
        root,
        `console.log(git.commitsBetween(${JSON.stringify(base)}, "HEAD").map(({ subject }) => subject).join(","));`,
        env,
      ).trim();
      return { subjects, runs: readFileSync(calls, "utf8").split("\n").length - 1 };
    };

    const one = runsFor("HEAD~1");
    const five = runsFor("HEAD~5");

    expect(one.subjects).toBe("change 5");
    expect(five.subjects).toBe("change 5,change 4,change 3,change 2,change 1");
    expect(five.runs).toBe(one.runs);
  });
});

test("gitRun runs git in the C locale, so git's messages are never translated", async () => {
  await inTemporaryTree({ "bin/.keep": "", "repository/.keep": "" }, (root) => {
    const env = withStubGit(root, 'printf "%s" "$LC_ALL"');

    const locale = runInNode(root, 'process.stdout.write(git.gitRun(["status"]).stdout);', {
      ...env,
      LC_ALL: "de_DE.UTF-8",
      LANG: "de_DE.UTF-8",
    });

    expect(locale).toBe("C");
  });
});
