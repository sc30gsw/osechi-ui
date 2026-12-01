import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";

const script = join(repositoryRoot, "scripts/check-private-terms.mjs");
const commitMessageHook = join(repositoryRoot, ".vite-hooks/commit-msg");
const madeUpTerm = "zorblax";
const otherMadeUpTerm = "quindle widgets";
const scissors = "# ------------------------ >8 ------------------------";

afterEach(() => {
  vi.unstubAllEnvs();
});

function environment(terms: string | undefined): NodeJS.ProcessEnv {
  const inherited = Object.entries(process.env).filter(([name]) => name !== "SOLIX_PRIVATE_TERMS");
  return {
    ...Object.fromEntries(inherited),
    ...(terms === undefined ? {} : { SOLIX_PRIVATE_TERMS: terms }),
  };
}

function temporaryDirectory(): string {
  return mkdtempSync(join(tmpdir(), "private-terms-"));
}

function textFile(content: string): string {
  const path = join(temporaryDirectory(), "text.md");
  writeFileSync(path, content);
  return path;
}

function run(command: string, args: string[], terms: string | undefined, cwd = repositoryRoot) {
  return spawnSync(command, args, { cwd, env: environment(terms), encoding: "utf8" });
}

function check(args: string[], terms: string | undefined, cwd = repositoryRoot) {
  return run("node", [script, ...args], terms, cwd);
}

test("text names a term in any case, and the report gives each line but never the term", () => {
  const path = textFile(
    ["fine", "built like ZorBlax", "Quindle Widgets inside", "zorbla x"].join("\n"),
  );
  const result = check(["--text", path], ` Zorblax ,quindle widgets\n\n,`);

  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`${path}:2:`);
  expect(result.stderr).toContain(`${path}:3:`);
  expect(result.stderr).not.toContain(`${path}:4:`);
  expect(result.stderr.toLowerCase()).not.toContain(madeUpTerm);
  expect(result.stderr.toLowerCase()).not.toContain(otherMadeUpTerm);
});

test("the commit-msg hook rejects a term anywhere above the scissors line, comment lines included", () => {
  const inBody = textFile(["feat: add a thing", "", "Built like zorblax."].join("\n"));
  const onHashLine = textFile(["feat: add a thing", "#42 zorblax"].join("\n"));
  const belowScissors = textFile(
    ["feat: add a thing", scissors, "- zorblax in the diff"].join("\n"),
  );

  const { repository, hook } = repositoryCommittingThroughTheHook();

  expect(run("sh", [hook, inBody], madeUpTerm, repository).status).toBe(1);
  expect(run("sh", [hook, onHashLine], madeUpTerm, repository).status).toBe(1);
  expect(run("sh", [hook, belowScissors], madeUpTerm, repository).status).toBe(0);
});

test("commit-msg is the only git hook", () => {
  expect(trackedFiles().filter((file) => file.startsWith(".vite-hooks/"))).toEqual([
    ".vite-hooks/commit-msg",
  ]);
});

function repositoryCommittingThroughTheHook(): {
  repository: string;
  hook: string;
  commit: (message: string, expectedStatus?: number, options?: string[]) => string;
} {
  const repository = temporaryDirectory();
  gitInScratchRepository(repository, ["init", "-q"]);
  const hooks = join(repository, ".git/test-hooks");
  const hook = join(hooks, "commit-msg");
  mkdirSync(hooks);
  mkdirSync(join(repository, "scripts"));
  copyFileSync(script, join(repository, "scripts/check-private-terms.mjs"));
  writeFileSync(hook, `#!/bin/sh -e\n${readFileSync(commitMessageHook, "utf8")}`);
  chmodSync(hook, 0o755);
  return {
    repository,
    hook,
    commit: (message, expectedStatus = 0, options = []) =>
      gitInScratchRepository(
        repository,
        [
          "-c",
          `core.hooksPath=${hooks}`,
          "commit",
          "-q",
          "--allow-empty",
          ...options,
          "-m",
          message,
        ],
        expectedStatus,
      ),
  };
}

test("a commit through commit-msg in a scratch repository is refused for a term in its message and made without one", () => {
  vi.stubEnv("SOLIX_PRIVATE_TERMS", madeUpTerm);
  const { repository, commit } = repositoryCommittingThroughTheHook();

  commit("feat: built like zorblax", 1);
  commit("feat: built plainly");
  expect(gitInScratchRepository(repository, ["log", "--format=%s"]).trim()).toBe(
    "feat: built plainly",
  );
});

test("a commit through commit-msg in a scratch repository is refused for a term in a staged file or a file name, and made when neither names one", () => {
  vi.stubEnv("SOLIX_PRIVATE_TERMS", madeUpTerm);
  const { repository, commit } = repositoryCommittingThroughTheHook();
  const git = (...args: string[]) => gitInScratchRepository(repository, args);
  const refusedWith = (file: string, content: string) => {
    writeFileSync(join(repository, file), content);
    git("add", file);
    commit(`feat: add ${file.replace(madeUpTerm, "a page")}`, 1);
    git("rm", "-q", "--cached", file);
    rmSync(join(repository, file));
  };

  refusedWith("notes.txt", "made like zorblax\n");
  refusedWith("zorblax.md", "plain\n");
  writeFileSync(join(repository, "plain.txt"), "plain\n");
  git("add", "plain.txt");
  commit("feat: add plain.txt");
  expect(git("log", "--format=%s").trim()).toBe("feat: add plain.txt");
});

test("commit-msg runs the check once, so without the variable it says it skipped once", () => {
  const { repository, hook } = repositoryCommittingThroughTheHook();

  const result = run("sh", [hook, textFile("feat: add a thing")], undefined, repository);

  expect(result.status).toBe(0);
  expect(result.stderr.split("SOLIX_PRIVATE_TERMS is not set")).toHaveLength(2);
});

test("an amend through commit-msg that takes a term out of the last message is made, since the hook reads no earlier message", () => {
  vi.stubEnv("SOLIX_PRIVATE_TERMS", madeUpTerm);
  const { repository, commit } = repositoryCommittingThroughTheHook();
  gitInScratchRepository(repository, ["commit", "-q", "--allow-empty", "-m", "feat: like zorblax"]);

  commit("feat: built plainly", 0, ["--amend"]);
  expect(gitInScratchRepository(repository, ["log", "--format=%s"]).trim()).toBe(
    "feat: built plainly",
  );
});

test("a repository scan reads what is staged, file names and commit messages, and masks the term", () => {
  const repository = temporaryDirectory();
  gitInScratchRepository(repository, ["init", "-q"]);
  writeFileSync(join(repository, "plain.txt"), "plain\n");
  gitInScratchRepository(repository, ["add", "."]);
  gitInScratchRepository(repository, ["commit", "-q", "-m", "start", "-m", "made like zorblax"]);
  writeFileSync(join(repository, "zorblax.md"), "plain\n");
  writeFileSync(join(repository, "notes.txt"), "plain\nmade like zorblax\n");
  gitInScratchRepository(repository, ["add", "."]);
  rmSync(join(repository, "notes.txt"));

  const result = check([], madeUpTerm, repository);

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("***.md: its name");
  expect(result.stderr).toContain("notes.txt:2:");
  expect(result.stderr).toMatch(/commit [0-9a-f]+: its message/);
  expect(result.stderr.toLowerCase()).not.toContain(madeUpTerm);
  expect(check([], "nothing-here-at-all", repository).status).toBe(0);
});

test("an unknown option stops the check, with or without the variable", () => {
  const path = textFile("plain");

  expect(check(["--messages", path], madeUpTerm).status).toBe(2);
  expect(check(["--text"], undefined).status).toBe(2);
});

test("without the variable the check says it skipped and passes", () => {
  const result = check(["--text", textFile(madeUpTerm)], undefined);

  expect(result.status).toBe(0);
  expect(result.stderr).toContain("SOLIX_PRIVATE_TERMS is not set");
});
