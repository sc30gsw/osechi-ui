import { chmodSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  FILE_SIMILARITY,
  TITLE_SIMILARITY,
  duplicateFileProblems,
  duplicatePullRequestProblems,
  duplicateTitleProblems,
  fileSimilarityOf,
  titleSimilarityOf,
  type PullRequestTitle,
} from "#/scripts/duplicate-pull-request-title.ts";
import { gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";
import { callsOf } from "#/tests/support/shims.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const check = join(repositoryRoot, "scripts/check-duplicate-pull-request-title.ts");
const pullsEndpoint = "repos/{owner}/{repo}/pulls?state=all&per_page=100";
const filesEndpoint = (number: number) => `repos/{owner}/{repo}/pulls/${number}/files?per_page=100`;
const pullRequestWorkflow = ".github/workflows/pull-request.yml";
const duplicateCheck =
  'node scripts/check-duplicate-pull-request-title.ts --title "$PULL_REQUEST_TITLE" --except "$PULL_REQUEST_NUMBER" --head "$PULL_REQUEST_HEAD"';
const duplicateGateOptions = {
  checkoutWith: { ref: "${{ github.event.pull_request.head.sha }}" },
  env: {
    GH_TOKEN: "${{ github.token }}",
    PULL_REQUEST_TITLE: "${{ github.event.pull_request.title }}",
    PULL_REQUEST_NUMBER: "${{ github.event.pull_request.number }}",
    PULL_REQUEST_HEAD: "${{ github.event.pull_request.head.sha }}",
  },
};

const newestReleasesTitle = "refactor(scripts): close the newest-releases follow-ups";
const lintTitle = "feat(lint): refuse clock and random reads in render and augmentation of Solid";
const textInputGiveTitle = "feat(core): give TextInput its label, messages, sections and variants";
const textInputAddTitle = "feat(core): add label, messages, sections and variants to TextInput";
const buttonBindTitle = "feat(core): bind Button's native root to the UI SDK button";
const buttonPutTitle = "feat(core): put Button's native root on the UI SDK button";
const accordionTitle =
  "feat(core): add Accordion with Item, Control, Panel and Chevron, and remove Disclosure";
const failsFirstVpTitle = "fix: run each fails-first commit with the vp it pins";
const failsFirstPnpmTitle = "fix: install the pnpm each fails-first commit pins";
const failsFirstFiles = [
  "scripts/check-fails-first.ts",
  "scripts/worktree-run.ts",
  "tests/fails-first.test.ts",
] as const;
const when358OpenedBeside352: readonly PullRequestTitle[] = [
  {
    number: 358,
    title: failsFirstPnpmTitle,
    state: "open",
    mergedAt: null,
    files: failsFirstFiles,
  },
  {
    number: 352,
    title: failsFirstVpTitle,
    state: "open",
    mergedAt: null,
    files: failsFirstFiles,
  },
];
const after352ClosedUnmerged: readonly PullRequestTitle[] = [
  {
    number: 358,
    title: failsFirstPnpmTitle,
    state: "open",
    mergedAt: null,
    files: failsFirstFiles,
  },
  {
    number: 352,
    title: failsFirstVpTitle,
    state: "closed",
    mergedAt: null,
    files: failsFirstFiles,
  },
];
const after220MergedIntoNonDefault: readonly PullRequestTitle[] = [
  {
    number: 223,
    title: "feat(core): stop setting the page font and give the library's own text the font token",
    state: "open",
    mergedAt: null,
    files: ["packages/core/src/Button.tsx"],
  },
  {
    number: 220,
    title: "feat(core): stop setting the page font and give the library's own text the font token",
    state: "closed",
    mergedAt: "2026-12-14T10:35:50Z",
    files: ["packages/core/src/Button.tsx"],
  },
];
const breakingGiveTitle = "feat(core)!: give the colour-scheme manager one subscription contract";
const useSubscriptionTitle =
  "feat(core): use one subscription contract for the colour-scheme manager";

const when194ClosedUnmerged: readonly PullRequestTitle[] = [
  { number: 194, title: textInputGiveTitle, state: "closed", mergedAt: null },
];

const when192ClosedUnmerged: readonly PullRequestTitle[] = [
  { number: 192, title: buttonBindTitle, state: "closed", mergedAt: null },
];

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

const apiRow = ({ number, title, state, mergedAt }: PullRequestTitle) => ({
  number,
  title,
  state,
  merged_at: mergedAt,
});

const slurped = (...pages: readonly (readonly PullRequestTitle[])[]) =>
  JSON.stringify(pages.map((page) => page.map(apiRow)));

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

  test(
    "before create, fails on the paraphrased #195 title while #194 is closed unmerged",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(titleSimilarityOf(textInputGiveTitle, textInputAddTitle)).toBeGreaterThanOrEqual(
        TITLE_SIMILARITY,
      );
      expect(
        duplicateTitleProblems(textInputAddTitle, when194ClosedUnmerged, {
          includeClosedUnmerged: true,
        }),
      ).toEqual([expect.stringMatching(/near-identical title.*#194/)]);
    },
  );

  test(
    "before create, fails on the paraphrased #193 title while #192 is closed unmerged",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(titleSimilarityOf(buttonBindTitle, buttonPutTitle)).toBeGreaterThanOrEqual(
        TITLE_SIMILARITY,
      );
      expect(
        duplicateTitleProblems(buttonPutTitle, when192ClosedUnmerged, {
          includeClosedUnmerged: true,
        }),
      ).toEqual([expect.stringMatching(/near-identical title.*#192/)]);
    },
  );

  test(
    "before create, fails on a near-identical title when the closed twin has a breaking-change mark",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(titleSimilarityOf(breakingGiveTitle, useSubscriptionTitle)).toBeGreaterThanOrEqual(
        TITLE_SIMILARITY,
      );
      expect(
        duplicateTitleProblems(
          useSubscriptionTitle,
          [{ number: 1, title: breakingGiveTitle, state: "closed", mergedAt: null }],
          { includeClosedUnmerged: true },
        ),
      ).toEqual([expect.stringMatching(/near-identical title.*#1/)]);
    },
  );

  test(
    "a later Accordion title does not collide with the closed unmerged TextInput pull request",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(titleSimilarityOf(textInputAddTitle, accordionTitle)).toBeLessThan(TITLE_SIMILARITY);
      expect(
        duplicateTitleProblems(accordionTitle, when194ClosedUnmerged, {
          includeClosedUnmerged: true,
        }),
      ).toEqual([]);
    },
  );

  test(
    "before create, fails when another non-merged pull request has the same head, even with a different title",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      const sha = "8d61e8bd21018cf7330d979089de8dcbd95c5355";
      expect(
        duplicateTitleProblems(
          textInputAddTitle,
          [
            {
              number: 194,
              title: "feat(core): unrelated",
              state: "closed",
              mergedAt: null,
              headSha: sha,
            },
          ],
          { includeClosedUnmerged: true, head: sha },
        ),
      ).toEqual([expect.stringMatching(/this head.*#194/)]);
    },
  );

  test(
    "on an open pull request, a closed unmerged near-identical twin does not block, and a same-head check without --head is skipped",
    { tags: ["rule:pull-request-title-one-open"] },
    () => {
      expect(
        duplicateTitleProblems(textInputAddTitle, when194ClosedUnmerged, {
          except: 195,
          includeClosedUnmerged: false,
        }),
      ).toEqual([]);
      expect(
        duplicateTitleProblems(
          textInputAddTitle,
          [
            {
              number: 194,
              title: textInputGiveTitle,
              state: "closed",
              mergedAt: null,
              headSha: "8d61e8bd21018cf7330d979089de8dcbd95c5355",
            },
          ],
          { includeClosedUnmerged: true },
        ),
      ).toEqual([expect.stringMatching(/near-identical title.*#194/)]);
    },
  );
});

describe("duplicateFileProblems", () => {
  test(
    "fails on the #352/#358 files as they stood on 2026-12-20, when both were open and the titles shared too few tokens for the title check",
    { tags: ["rule:pull-request-files-one-open"] },
    () => {
      expect(titleSimilarityOf(failsFirstVpTitle, failsFirstPnpmTitle)).toBeLessThan(
        TITLE_SIMILARITY,
      );
      expect(fileSimilarityOf(failsFirstFiles, failsFirstFiles)).toBe(1);
      expect(
        duplicateTitleProblems(failsFirstPnpmTitle, when358OpenedBeside352, {
          except: 358,
          includeClosedUnmerged: false,
        }),
      ).toEqual([]);
      expect(
        duplicateFileProblems(failsFirstFiles, when358OpenedBeside352, { except: 358 }),
      ).toEqual([expect.stringMatching(/changed files.*#352/)]);
      expect(
        duplicatePullRequestProblems(failsFirstPnpmTitle, when358OpenedBeside352, {
          except: 358,
          includeClosedUnmerged: false,
          files: failsFirstFiles,
        }),
      ).toEqual([expect.stringMatching(/changed files.*#352/)]);
    },
  );

  test(
    "a closed unmerged twin with the same files does not block, so a remake after closing the old pull request still opens, and a merged twin into a non-default branch does not block the remake onto main",
    { tags: ["rule:pull-request-files-one-open"] },
    () => {
      expect(
        duplicateFileProblems(failsFirstFiles, after352ClosedUnmerged, { except: 358 }),
      ).toEqual([]);
      expect(
        duplicatePullRequestProblems(failsFirstPnpmTitle, after352ClosedUnmerged, {
          except: 358,
          includeClosedUnmerged: false,
          files: failsFirstFiles,
        }),
      ).toEqual([]);
      expect(
        duplicateFileProblems(["packages/core/src/Button.tsx"], after220MergedIntoNonDefault, {
          except: 223,
        }),
      ).toEqual([]);
    },
  );

  test(
    "empty file sets and a share below three quarters pass, and a title collision is reported before a file collision",
    { tags: ["rule:pull-request-files-one-open"] },
    () => {
      expect(fileSimilarityOf([], failsFirstFiles)).toBe(0);
      expect(
        fileSimilarityOf(failsFirstFiles, [...failsFirstFiles, "scripts/other.ts", "README.md"]),
      ).toBeLessThan(FILE_SIMILARITY);
      expect(duplicateFileProblems([], when358OpenedBeside352, { except: 358 })).toEqual([]);
      expect(
        duplicatePullRequestProblems(lintTitle, when168OpenedBeside167, {
          except: 168,
          includeClosedUnmerged: false,
          files: failsFirstFiles,
        }),
      ).toEqual([expect.stringContaining("#167")]);
    },
  );
});

const ghStandIn = (answer: string, log: string, files: string) => `#!/usr/bin/env node
const { appendFileSync, readFileSync } = require("node:fs");
const args = process.argv.slice(2).join(" ");
appendFileSync(${JSON.stringify(log)}, args + "\\n");
const filesMatch = /pulls\\/(\\d+)\\/files/.exec(args);
if (filesMatch !== null) {
  const listed = JSON.parse(readFileSync(${JSON.stringify(files)}, "utf8"));
  const names = listed[filesMatch[1]] ?? [];
  process.stdout.write(JSON.stringify([names.map((filename) => ({ filename }))]));
  process.exit(0);
}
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
  filesByNumber: Record<string, readonly string[]> = {},
): Promise<T> {
  return inTemporaryTree(
    { answer, "bin/.keep": "", files: JSON.stringify(filesByNumber) },
    (root) => {
      const gh = join(root, "bin/gh");
      writeFileSync(gh, ghStandIn(join(root, "answer"), `${gh}.calls`, join(root, "files")));
      chmodSync(gh, 0o755);
      return use({ ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }, gh);
    },
  );
}

async function checked(
  answer: string,
  args: string[],
  filesByNumber: Record<string, readonly string[]> = {},
) {
  return withGhStandIn(
    answer,
    (env, gh) => ({
      ...spawnSync(process.execPath, [check, ...args], { encoding: "utf8", env }),
      calls: callsOf(gh),
    }),
    filesByNumber,
  );
}

describe("the duplicate pull request title check", () => {
  test(
    "before create, fails on a closed unmerged #167 with the #168 title, after reading every page of gh api pulls",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const run = await checked(slurped(after167Closed), ["--title", lintTitle]);

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("#167");
      expect(run.calls).toEqual([`api --paginate --slurp ${pullsEndpoint}`]);
    },
  );

  test(
    "with --except, passes when the only twin is closed unmerged, and fails when another is open",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const alone = await checked(slurped(after167Closed), [
        "--title",
        lintTitle,
        "--except",
        "168",
      ]);
      const beside = await checked(slurped(when168OpenedBeside167), [
        "--title",
        lintTitle,
        "--except",
        "168",
      ]);

      expect(alone.status).toBe(0);
      expect(alone.stdout).toBe(
        "No other open pull request has this title, a near-identical one, or nearly the same changed files.\n",
      );
      expect(beside.status).toBe(1);
      expect(beside.stderr).toContain("#167");
    },
  );

  test(
    "reads merged_at and a missing merged_at the way the pulls REST endpoint writes them",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const run = await checked(
        JSON.stringify([
          [
            { number: 168, title: lintTitle, state: "open", merged_at: null },
            {
              number: 1,
              title: "feat(core): unrelated",
              state: "closed",
              merged_at: "2026-12-08T15:09:25Z",
            },
            { number: 2, title: "chore: no merged_at key", state: "closed" },
          ],
        ]),
        ["--title", lintTitle, "--except", "168"],
      );

      expect(run.status).toBe(0);
      expect(run.stdout).toBe(
        "No other open pull request has this title, a near-identical one, or nearly the same changed files.\n",
      );
    },
  );

  test(
    "before create, fails on the paraphrased #195 title against a closed unmerged #194, as #195 was opened",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const run = await checked(slurped(when194ClosedUnmerged), ["--title", textInputAddTitle]);

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("#194");
      expect(run.stderr).toContain("near-identical title");
    },
  );

  test(
    "with --head, fails when a closed unmerged pull request has that commit",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const sha = "8d61e8bd21018cf7330d979089de8dcbd95c5355";
      const run = await checked(
        JSON.stringify([
          [
            {
              number: 194,
              title: "feat(core): unrelated",
              state: "closed",
              merged_at: null,
              head: { sha },
            },
          ],
        ]),
        ["--title", textInputAddTitle, "--head", sha],
      );

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("#194");
      expect(run.stderr).toContain("this head");
    },
  );

  test(
    "finds a closed unmerged twin on a second page after 100 newer merged pulls, as #43 would sit past a single --limit 100",
    { tags: ["rule:pull-request-title-one-open"] },
    async () => {
      const newerMerged = Array.from({ length: 100 }, (_, index) => ({
        number: 200 - index,
        title: `chore: filler ${index}`,
        state: "closed" as const,
        mergedAt: "2026-12-01T00:00:00Z",
      }));
      const closedUnmerged43: PullRequestTitle = {
        number: 43,
        title: lintTitle,
        state: "closed",
        mergedAt: null,
      };
      const run = await checked(slurped(newerMerged, [closedUnmerged43]), ["--title", lintTitle]);

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("#43");
      expect(run.calls).toEqual([`api --paginate --slurp ${pullsEndpoint}`]);
    },
  );

  test(
    "with --except, fails on the #352 files while #352 is open, as #358 was opened, and reads each open pull request's files",
    { tags: ["rule:pull-request-files-one-open"] },
    async () => {
      const files = { "352": failsFirstFiles, "358": failsFirstFiles };
      const run = await checked(
        slurped(when358OpenedBeside352),
        ["--title", failsFirstPnpmTitle, "--except", "358"],
        files,
      );

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("#352");
      expect(run.stderr).toContain("changed files");
      expect(run.calls).toEqual([
        `api --paginate --slurp ${pullsEndpoint}`,
        `api --paginate --slurp ${filesEndpoint(358)}`,
        `api --paginate --slurp ${filesEndpoint(352)}`,
      ]);
    },
  );

  test(
    "with --except, passes when the only twin with the same files is closed unmerged, and does not read files when no other pull request is open",
    { tags: ["rule:pull-request-files-one-open"] },
    async () => {
      const run = await checked(slurped(after352ClosedUnmerged), [
        "--title",
        failsFirstPnpmTitle,
        "--except",
        "358",
      ]);

      expect(run.status).toBe(0);
      expect(run.calls).toEqual([`api --paginate --slurp ${pullsEndpoint}`]);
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
      case: "a head that is not a sha",
      args: ["--title", lintTitle, "--head", "HEAD"],
      message: "usage:",
    },
    {
      case: "a failed gh",
      args: ["--title", lintTitle],
      answer: "fail",
      message: `gh api ${pullsEndpoint} failed`,
    },
    {
      case: "an answer that is not a list",
      args: ["--title", lintTitle],
      answer: '{"message":"Not Found"}',
      message: `gh api ${pullsEndpoint} gave no list`,
    },
  ])("exits 2 on $case", async ({ args, answer = "[]", message }) => {
    const run = await checked(answer, args);

    expect(run.status).toBe(2);
    expect(run.stderr).toContain(message);
  });
});

test(
  `on every pull request, the duplicate job of ${pullRequestWorkflow} is a read-only gate job running ${duplicateCheck} with --except`,
  { tags: ["rule:pull-request-files-one-open"] },
  () => {
    expect(
      gateJobProblems(
        workflowAt(pullRequestWorkflow),
        "duplicate",
        duplicateCheck,
        duplicateGateOptions,
      ),
    ).toEqual([]);
  },
);
