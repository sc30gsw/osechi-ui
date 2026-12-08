import { chmodSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  duplicateTitleProblems,
  type PullRequestTitle,
} from "#/scripts/duplicate-pull-request-title.ts";
import { callsOf } from "#/tests/support/shims.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const check = join(repositoryRoot, "scripts/check-duplicate-pull-request-title.ts");

const newestReleasesTitle = "refactor(scripts): close the newest-releases follow-ups";
const lintTitle = "feat(lint): refuse clock and random reads in render and augmentation of Solid";

const when139Opened: readonly PullRequestTitle[] = [
  { number: 139, title: newestReleasesTitle, state: "open", mergedAt: null },
  { number: 138, title: newestReleasesTitle, state: "closed", mergedAt: null },
];

const when168OpenedBeside167: readonly PullRequestTitle[] = [
  { number: 168, title: lintTitle, state: "open", mergedAt: null },
  { number: 167, title: lintTitle, state: "open", mergedAt: null },
];

const after167Closed: readonly PullRequestTitle[] = [
  { number: 168, title: lintTitle, state: "open", mergedAt: null },
  { number: 167, title: lintTitle, state: "closed", mergedAt: null },
];

describe("duplicateTitleProblems", () => {
  test(
    "before create, fails on the #138/#139 title while #138 is closed unmerged, which is how #139 was opened",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(
        duplicateTitleProblems(newestReleasesTitle, when139Opened, {
          includeClosedUnmerged: true,
        }),
      ).toEqual([expect.stringMatching(/#138|#139/)]);
      expect(
        duplicateTitleProblems(newestReleasesTitle, when139Opened, {
          includeClosedUnmerged: true,
        })[0],
      ).toContain("Update or reopen");
    },
  );

  test(
    "before create, fails on #167/#168 as they stood on 2026-12-08 with the same title",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(
        duplicateTitleProblems(lintTitle, when168OpenedBeside167, {
          includeClosedUnmerged: true,
        }),
      ).toEqual([expect.stringMatching(/#168.*#167|#167.*#168/)]);
      expect(
        duplicateTitleProblems(lintTitle, after167Closed, { includeClosedUnmerged: true }),
      ).toEqual([expect.stringMatching(/#168|#167/)]);
    },
  );

  test(
    "on an open pull request, fails only for another open twin, so a closed unmerged #138 does not block #139, and passes once every twin is merged or the title differs",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(
        duplicateTitleProblems(newestReleasesTitle, when139Opened, {
          except: 139,
          includeClosedUnmerged: false,
        }),
      ).toEqual([]);
      expect(
        duplicateTitleProblems(lintTitle, when168OpenedBeside167, {
          except: 168,
          includeClosedUnmerged: false,
        }),
      ).toEqual([expect.stringContaining("#167")]);
      expect(
        duplicateTitleProblems(lintTitle, after167Closed, {
          except: 168,
          includeClosedUnmerged: false,
        }),
      ).toEqual([]);
      expect(
        duplicateTitleProblems("feat(tabs): something else", when168OpenedBeside167, {
          includeClosedUnmerged: true,
        }),
      ).toEqual([]);
    },
  );
});

const ghStandIn = (answer: string, log: string) => `#!/usr/bin/env node
const { appendFileSync, readFileSync } = require("node:fs");
appendFileSync(${JSON.stringify(log)}, process.argv.slice(2).join(" ") + "\\n");
const answer = readFileSync(${JSON.stringify(answer)}, "utf8");
if (answer === "fail") {
  process.stderr.write("HTTP 404: Not Found");
  process.exit(1);
}
process.stdout.write(answer);
`;

async function withGhStandIn<T>(
  answer: string,
  use: (env: NodeJS.ProcessEnv, gh: string) => T | Promise<T>,
): Promise<T> {
  return inTemporaryTree({ answer, "bin/.keep": "" }, (root) => {
    const gh = join(root, "bin/gh");
    writeFileSync(gh, ghStandIn(join(root, "answer"), `${gh}.calls`));
    chmodSync(gh, 0o755);
    return use({ ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }, gh);
  });
}

async function checked(answer: string, args: string[]) {
  return withGhStandIn(answer, (env, gh) => ({
    ...spawnSync(process.execPath, [check, ...args], { encoding: "utf8", env }),
    calls: callsOf(gh),
  }));
}

describe("the duplicate pull request title check", () => {
  test(
    "before create, fails on a closed unmerged #167 with the #168 title, after reading gh pr list --state all",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const run = await checked(JSON.stringify(after167Closed), ["--title", lintTitle]);

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("#167");
      expect(run.calls).toEqual([
        "pr list --state all --limit 100 --json number,title,state,mergedAt",
      ]);
    },
  );

  test(
    "with --except, passes when the only twin is closed unmerged, and fails when another is open",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const alone = await checked(JSON.stringify(after167Closed), [
        "--title",
        lintTitle,
        "--except",
        "168",
      ]);
      const beside = await checked(JSON.stringify(when168OpenedBeside167), [
        "--title",
        lintTitle,
        "--except",
        "168",
      ]);

      expect(alone.status).toBe(0);
      expect(alone.stdout).toBe("No other non-merged pull request has this title.\n");
      expect(beside.status).toBe(1);
      expect(beside.stderr).toContain("#167");
    },
  );

  test(
    "reads a MERGED state and a missing mergedAt the way gh pr list writes them",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const run = await checked(
        JSON.stringify([
          { number: 168, title: lintTitle, state: "OPEN", mergedAt: null },
          {
            number: 1,
            title: "feat(core): unrelated",
            state: "MERGED",
            mergedAt: "2026-12-08T15:09:25Z",
          },
          { number: 2, title: "chore: no mergedAt key", state: "CLOSED" },
        ]),
        ["--title", lintTitle, "--except", "168"],
      );

      expect(run.status).toBe(0);
      expect(run.stdout).toBe("No other non-merged pull request has this title.\n");
    },
  );

  test.each([
    { case: "no title", args: [], message: "usage:" },
    { case: "a blank title", args: ["--title", "  "], message: "usage:" },
    {
      case: "an except that is not a number",
      args: ["--title", lintTitle, "--except", "#168"],
      message: "usage:",
    },
    {
      case: "a failed gh",
      args: ["--title", lintTitle],
      answer: "fail",
      message: "gh pr list failed",
    },
    {
      case: "an answer that is not a list",
      args: ["--title", lintTitle],
      answer: '{"message":"Not Found"}',
      message: "gh pr list gave no list",
    },
  ])("exits 2 on $case", async ({ args, answer = "[]", message }) => {
    const run = await checked(answer, args);

    expect(run.status).toBe(2);
    expect(run.stderr).toContain(message);
  });
});
