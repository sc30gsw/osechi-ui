import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  type ChangeScope,
  changedFilesIn,
  changeScopeOf,
  failureLines,
  mayChangePins,
  verdictOf,
  warningLines,
} from "#/scripts/newest-releases.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const behind = { kind: "behind", message: "playwright: 1.63.0 is behind 1.65.1." } as const;
const holdFailed = { kind: "hold", message: "playwright: its hold no longer applies." } as const;
const problems = [behind, holdFailed];
const noEvent = () => {
  throw new Error("this run reads no event file");
};
const shaA = "a".repeat(40);
const shaB = "b".repeat(40);

function mergeGroupEvent(group: Record<string, unknown>) {
  return () => ({ action: "checks_requested", merge_group: group });
}

const onAMergeGroup = { GITHUB_EVENT_NAME: "merge_group", GITHUB_EVENT_PATH: "/event.json" };

test("a merge group's run diffs the merge group's head against its parent commit and names the branch it merges into, as a pull request's run diffs its merge commit against its base branch", () => {
  expect(
    changeScopeOf(
      onAMergeGroup,
      mergeGroupEvent({ base_ref: "refs/heads/release-2", base_sha: shaA, head_sha: shaB }),
    ),
  ).toEqual({ base: "release-2", range: `${shaA}...${shaB}` });
  expect(
    changeScopeOf({ GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: "release-2" }, noEvent),
  ).toEqual({ base: "release-2", range: "refs/remotes/origin/release-2...HEAD" });
});

test("a run on any other event has no base to diff against, so every problem fails it", () => {
  for (const GITHUB_EVENT_NAME of ["push", "schedule", "workflow_dispatch", undefined]) {
    expect(changeScopeOf({ GITHUB_EVENT_NAME, GITHUB_BASE_REF: "main" }, noEvent)).toBe(undefined);
  }
});

const malformedGroups: [what: string, group: unknown, named: string][] = [
  ["no merge_group", undefined, "merge_group.base_ref is undefined"],
  [
    "a short base SHA",
    { base_ref: "refs/heads/main", base_sha: "abc123", head_sha: shaB },
    'merge_group.base_sha is "abc123"',
  ],
  [
    "a head SHA that git would read as an option",
    { base_ref: "refs/heads/main", base_sha: shaA, head_sha: "--output=/tmp/x" },
    'merge_group.head_sha is "--output=/tmp/x"',
  ],
  [
    "a base ref that names no branch",
    { base_ref: "main", base_sha: shaA, head_sha: shaB },
    'merge_group.base_ref is "main"',
  ],
];

test.for(malformedGroups)(
  "a merge group's run fails by name on an event with %s, so it never guesses its range",
  ([, group, named]) => {
    expect(() =>
      changeScopeOf(onAMergeGroup, () => ({ action: "checks_requested", merge_group: group })),
    ).toThrow(named);
  },
);

test("a pull request's run with no GITHUB_BASE_REF fails by name", () => {
  expect(() => changeScopeOf({ GITHUB_EVENT_NAME: "pull_request" }, noEvent)).toThrow(
    "GITHUB_BASE_REF",
  );
});

test("a failing run with a pin behind gives the same advice in a merge group as on a pull request to the same base branch, and none when only a hold fails", () => {
  const onAPullRequest = changeScopeOf(
    { GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: "release-2" },
    noEvent,
  );
  const inAMergeGroup = changeScopeOf(
    onAMergeGroup,
    mergeGroupEvent({ base_ref: "refs/heads/release-2", base_sha: shaA, head_sha: shaB }),
  );

  expect(failureLines([behind], inAMergeGroup)).toEqual(failureLines([behind], onAPullRequest));
  expect(failureLines([behind], inAMergeGroup)).toHaveLength(3);
  expect(warningLines([behind], "release-2")).toHaveLength(2);
  expect(failureLines([holdFailed], inAMergeGroup)).toEqual([holdFailed.message]);
});

const pathsOfAPullRequest = [
  (n: number) => `packages/p${n}/package.json`,
  (n: number) => `.github/workflows/newest-releases-p${n}.yml`,
  (n: number) => `docs/p${n}/pnpm-lock.yaml`,
  (n: number) => `packages/p${n}/src/index.ts`,
  (n: number) => `notes/p${n}.md`,
];

const queues = fc.array(
  fc.uniqueArray(fc.integer({ min: 0, max: pathsOfAPullRequest.length - 1 }), {
    minLength: 1,
    maxLength: pathsOfAPullRequest.length,
  }),
  { minLength: 1, maxLength: 3 },
);

function write(root: string, path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

type Run = { files: string[] | undefined; verdict: unknown; failure: string[]; warning: string[] };

function runOf(scope: ChangeScope | undefined, root: string): Run {
  const files = scope ? changedFilesIn(scope, root) : undefined;
  const verdict = verdictOf(problems, files);
  return {
    files: files?.toSorted(),
    verdict,
    failure: failureLines(verdict.failures, scope),
    warning: scope ? warningLines(verdict.warnings, scope.base) : [],
  };
}

test("for generated queues of pull requests, each merge group's run, built as GitHub builds it on the merge group ahead, lists the files of its own pull request and gives the verdict and the lines that pull request's own run gives once main holds the pull requests ahead", async (context) => {
  await assertProperty(
    context,
    fc.asyncProperty(queues, (queue) =>
      inTemporaryTree({ "README.md": "base\n" }, (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        git("init", "--quiet", "--initial-branch=main");
        git("add", ".");
        git("commit", "--quiet", "--message=base");
        const base = git("rev-parse", "HEAD");
        const pullRequests = queue.map((picked, index) => {
          const number = index + 1;
          const files = picked.map((at) => pathsOfAPullRequest[at](number));
          git("switch", "--quiet", "--create", `pr-${number}`, base);
          for (const file of files) write(root, file, `pull request ${number}\n`);
          git("add", ".");
          git("commit", "--quiet", `--message=feat: pull request ${number}`);
          return { number, files };
        });

        let ahead = base;
        for (const { number, files } of pullRequests) {
          git("switch", "--quiet", "--detach", ahead);
          git("merge", "--quiet", "--no-ff", `--message=merge group ${number}`, `pr-${number}`);
          const group = git("rev-parse", "HEAD");
          const inTheQueue = runOf(
            changeScopeOf(
              onAMergeGroup,
              mergeGroupEvent({ base_ref: "refs/heads/main", base_sha: ahead, head_sha: group }),
            ),
            root,
          );

          git("update-ref", "refs/remotes/origin/main", ahead);
          git("switch", "--quiet", "--detach", ahead);
          git("merge", "--quiet", "--no-ff", `--message=pull ${number} merge`, `pr-${number}`);
          const onItsPullRequest = runOf(
            changeScopeOf({ GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: "main" }, noEvent),
            root,
          );

          expect(inTheQueue).toEqual(onItsPullRequest);
          expect(inTheQueue.files).toEqual(files.toSorted());
          expect(inTheQueue.verdict).toEqual(
            mayChangePins(files)
              ? { failures: problems, warnings: [] }
              : { failures: [holdFailed], warnings: [behind] },
          );
          ahead = group;
        }
      }),
    ),
    { numRuns: 25, examples: [[[[0], [4]]], [[[4], [0, 4]]], [[[3, 4]]]] },
  );
}, 120_000);
