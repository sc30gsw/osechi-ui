import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  mergedBranchProblems,
  type PullRequest,
  pullRequestsIn,
  retargets,
} from "#/scripts/merged-pull-requests.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const pushCheck = join(repositoryRoot, "scripts/check-push-merged-branch.ts");
const retargetScript = join(repositoryRoot, "scripts/retarget-children.ts");
const hookFile = join(repositoryRoot, ".vite-hooks/pre-push");
const retargetWorkflow = ".github/workflows/retarget-children.yml";
const recorded = readFileSync(
  join(repositoryRoot, "tests/fixtures/merged-branch/pulls-of-p3-14b-validation-timing.json"),
  "utf8",
);
const mergedBranch = "claude/p3-14b-validation-timing";
const pushedAfterTheMerge = {
  localSha: "7c4066bf3d0e5a1c4a0f4d2a7e3b0c5d6e7f8a9b",
  remoteRef: `refs/heads/${mergedBranch}`,
  remoteSha: "89498c04abda4f51062e105f61784cfb1e8c6e54",
};
const refusalOf239 = `Refused: ${mergedBranch} is the head of #239, which merged into main at 2026-12-16T21:57:57Z, so a commit pushed to ${mergedBranch} now never reaches main. Branch from main, push the commits there, and open a new pull request.`;

function pullRequest(number: number, base: string, mergedAt: string | null = null): PullRequest {
  return { number, base, mergedAt };
}

function withStandInGh<T>(script: string, run: (env: NodeJS.ProcessEnv, calls: string) => T) {
  return inTemporaryTree({ "bin/.keep": "", answer: recorded }, (root) => {
    const calls = join(root, "calls");
    writeFileSync(
      join(root, "bin/gh"),
      `#!/bin/sh\necho "$*" >> ${calls}\ncd ${root}\n${script}\n`,
      {
        mode: 0o755,
      },
    );
    return run({ ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }, calls);
  });
}

function pushChecked(env: NodeJS.ProcessEnv, url = "https://github.com/sc30gsw/osechi-ui.git") {
  const line = `refs/heads/work ${pushedAfterTheMerge.localSha} ${pushedAfterTheMerge.remoteRef} ${pushedAfterTheMerge.remoteSha}\n`;
  return spawnSync(process.execPath, [pushCheck, url], { input: line, encoding: "utf8", env });
}

test(
  "a merged pull request retargets each open pull request based on its head branch to the branch it merged into, which #237 and #253 needed by hand, from a workflow that only calls the script",
  { tags: ["rule:merged-parent-retargets-children"] },
  async () => {
    expect(
      retargets(
        [
          pullRequest(238, "claude/p3-13e-color-functions"),
          pullRequest(240, "claude/p3-14b-validation-timing"),
          pullRequest(241, "claude/p3-13e-color-functions"),
        ],
        { head: "claude/p3-13e-color-functions", base: "claude/p3-13d-css-variables-resolver" },
      ),
    ).toEqual([
      { number: 238, base: "claude/p3-13d-css-variables-resolver" },
      { number: 241, base: "claude/p3-13d-css-variables-resolver" },
    ]);
    expect(retargets([pullRequest(1, "main")], { head: "main", base: "main" })).toEqual([]);
    expect(() => pullRequestsIn([{ number: "1" }])).toThrow("not a pull request");

    await withStandInGh(
      [
        'case "$*" in',
        `  *"pulls?state=open"*) echo '[[{"number":254,"base":{"ref":"claude/p3-12e-modal-compound"},"merged_at":null}]]' ;;`,
        `  *) echo '{}' ;;`,
        "esac",
      ].join("\n"),
      (env, calls) => {
        const run = spawnSync(process.execPath, [retargetScript], {
          encoding: "utf8",
          env: {
            ...env,
            GH_REPO: "sc30gsw/osechi-ui",
            MERGED_HEAD: "claude/p3-12e-modal-compound",
            MERGED_BASE: "main",
          },
        });
        expect([run.status, run.stderr]).toEqual([0, ""]);
        expect(readFileSync(calls, "utf8").split("\n")).toEqual([
          "api --paginate --slurp repos/sc30gsw/osechi-ui/pulls?state=open&base=claude%2Fp3-12e-modal-compound&per_page=100",
          "api -X PATCH -f base=main repos/sc30gsw/osechi-ui/pulls/254",
          "",
        ]);
      },
    );

    const { on, jobs = {} } = workflowAt(retargetWorkflow);
    expect(on).toEqual({ pull_request: { types: ["closed"] } });
    expect(Object.keys(jobs)).toEqual(["retarget"]);
    const { if: when, permissions, steps = [] } = jobs.retarget ?? {};
    expect(when).toBe("${{ github.event.pull_request.merged }}");
    expect(permissions).toEqual({ contents: "read", "pull-requests": "write" });
    expect(steps.at(-1)).toEqual({
      run: "node scripts/retarget-children.ts",
      env: {
        GH_TOKEN: "${{ github.token }}",
        GH_REPO: "${{ github.repository }}",
        MERGED_HEAD: "${{ github.event.pull_request.head.ref }}",
        MERGED_BASE: "${{ github.event.pull_request.base.ref }}",
      },
    });
  },
);

test(
  "pre-push refuses a push to a branch whose pull request merged, as the commits pushed to #239's branch after its merge were, on GitHub's recorded answer",
  { tags: ["rule:push-merged-branch-refused"] },
  async () => {
    expect(
      mergedBranchProblems([pushedAfterTheMerge], () => ({
        pullRequests: pullRequestsIn(JSON.parse(recorded)),
      })),
    ).toEqual({ refusals: [refusalOf239], notes: [] });
    expect(
      mergedBranchProblems(
        [pushedAfterTheMerge, { ...pushedAfterTheMerge, remoteRef: "refs/tags/v1" }],
        () => ({ pullRequests: [pullRequest(250, "main")] }),
      ),
    ).toEqual({ refusals: [], notes: [] });

    await withStandInGh("cat answer", (env, calls) => {
      const run = pushChecked(env);
      expect([run.status, run.stderr]).toEqual([1, `${refusalOf239}\n`]);
      expect(readFileSync(calls, "utf8")).toBe(
        "api repos/sc30gsw/osechi-ui/pulls?head=sc30gsw%3Aclaude%2Fp3-14b-validation-timing&state=closed&per_page=100\n",
      );
      expect(pushChecked(env, "/tmp/remote.git")).toMatchObject({ status: 0, stderr: "" });
    });
    expect(readFileSync(hookFile, "utf8")).toBe(
      [
        "set -e",
        "pushed=$(cat)",
        `printf '%s\\n' "$pushed" | node scripts/check-push-fast-forward.mjs`,
        `printf '%s\\n' "$pushed" | node scripts/check-pushed-fixes.ts`,
        `printf '%s\\n' "$pushed" | node scripts/check-push-merged-branch.ts "$2"`,
        "",
      ].join("\n"),
    );
  },
);

test(
  "pre-push lets the push through with a one-line note when GitHub cannot answer, refuses a login, or gives no answer within 3 s, so a missing network never blocks a push",
  { tags: ["rule:push-merged-branch-refused"] },
  async () => {
    for (const [script, said] of [
      ["echo 'HTTP 401: Bad credentials' >&2; exit 1", "HTTP 401: Bad credentials"],
      ["echo 'error connecting to api.github.com' >&2; exit 1", "error connecting"],
      ["echo 'not json'", "JSON"],
      ["exec sleep 30", "ETIMEDOUT"],
    ]) {
      await withStandInGh(script, (env) => {
        const started = performance.now();
        const run = pushChecked(env);
        expect(performance.now() - started, script).toBeLessThan(6000);
        expect(run.status, script).toBe(0);
        expect(run.stderr, script).toMatch(
          new RegExp(
            `^Note: this push goes ahead unchecked, since GitHub did not say whether a pull request from ${mergedBranch} merged: .*${said}.*\\n$`,
          ),
        );
      });
    }
  },
);
