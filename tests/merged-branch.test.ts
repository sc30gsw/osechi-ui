import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  type Contains,
  mergedBranchProblems,
  type PullRequest,
  pullRequestsIn,
  retargets,
} from "#/scripts/merged-pull-requests.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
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
const mergeOf239 = "632d38f769c539d009063c843f41c9978e55d1d1";
const headOf239 = "89498c04abda4f51062e105f61784cfb1e8c6e54";
const pushedAfterTheMerge = {
  localSha: "7c4066bf3d0e5a1c4a0f4d2a7e3b0c5d6e7f8a9b",
  remoteRef: `refs/heads/${mergedBranch}`,
  remoteSha: "89498c04abda4f51062e105f61784cfb1e8c6e54",
};

function refusalOf239(pushed: string, mergeCommit = mergeOf239): string {
  return `Refused: ${mergedBranch} is the head of #239, which merged into main at 2026-12-16T21:57:57Z as ${mergeCommit.slice(0, 7)}, and the pushed commit ${pushed.slice(0, 7)} does not hold that merge. Fetch main, then start ${mergedBranch} again from main, or merge main into it, and open a new pull request.`;
}

const thisRepository = { name: "sc30gsw/osechi-ui", defaultBranch: "main" };
const mergeOf413 = "2026-12-23T06:55:31Z";
const closeOf420 = "2026-12-23T06:55:38Z";

function pullRequest(number: number, base: string, closed: string | null = null): PullRequest {
  return { number, base, merged: null, closed };
}

function mergedParent(head: string, base: string, mergedAt = mergeOf413) {
  return { headRepository: thisRepository.name, head, base, mergedAt };
}

function withStandInGh<T>(
  script: string,
  run: (env: NodeJS.ProcessEnv, calls: string, root: string) => T,
  answer = recorded,
) {
  return inTemporaryTree({ "bin/.keep": "", answer }, (root) => {
    const calls = join(root, "calls");
    writeFileSync(
      join(root, "bin/gh"),
      `#!/bin/sh\necho "$*" >> ${calls}\ncd ${root}\n${script}\n`,
      {
        mode: 0o755,
      },
    );
    return run({ ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }, calls, root);
  });
}

function pushChecked(
  env: NodeJS.ProcessEnv,
  { cwd = repositoryRoot, localSha = pushedAfterTheMerge.localSha } = {},
  url = "https://github.com/sc30gsw/osechi-ui.git",
) {
  const line = `refs/heads/work ${localSha} ${pushedAfterTheMerge.remoteRef} ${pushedAfterTheMerge.remoteSha}\n`;
  return spawnSync(process.execPath, [pushCheck, url], { cwd, input: line, encoding: "utf8", env });
}

test(
  "a merged pull request retargets each unmerged pull request based on its head branch to the branch it merged into, which #237 and #253 needed by hand, reopens one GitHub closed at or after the merge, which #420, #474 and #470 needed remade, and leaves a child closed earlier closed, from a workflow that only calls the script",
  { tags: ["rule:merged-parent-retargets-children"] },
  async () => {
    expect(
      retargets(
        [
          pullRequest(238, "claude/p3-13e-color-functions"),
          pullRequest(240, "claude/p3-14b-validation-timing"),
          pullRequest(241, "claude/p3-13e-color-functions"),
        ],
        mergedParent("claude/p3-13e-color-functions", "claude/p3-13d-css-variables-resolver"),
        thisRepository,
      ),
    ).toEqual([
      { number: 238, base: "claude/p3-13d-css-variables-resolver", reopen: false },
      { number: 241, base: "claude/p3-13d-css-variables-resolver", reopen: false },
    ]);
    expect(
      retargets(
        [
          pullRequest(420, "claude/p5-form", closeOf420),
          pullRequest(419, "claude/p5-form", "2026-12-23T06:55:30Z"),
          pullRequest(441, "claude/p5-form"),
          {
            number: 413,
            base: "claude/p5-form",
            merged: { at: mergeOf413, commit: "x", head: "y" },
            closed: mergeOf413,
          },
        ],
        mergedParent("claude/p5-form", "main"),
        thisRepository,
      ),
    ).toEqual([
      { number: 420, base: "main", reopen: true },
      { number: 441, base: "main", reopen: false },
    ]);
    expect(() => pullRequestsIn([{ number: "1" }])).toThrow(
      "a pull request's number is not a number.",
    );
    expect(() =>
      pullRequestsIn([{ number: 239, base: { ref: "main" }, merged_at: "2026-12-16T21:57:57Z" }]),
    ).toThrow("the merge_commit_sha of merged #239 is not text.");

    await withStandInGh(
      [
        'case "$*" in',
        `  *"pulls?state=all"*) echo '[[{"number":420,"base":{"ref":"claude/p5-form"},"merged_at":null,"closed_at":"${closeOf420}"},{"number":254,"base":{"ref":"claude/p5-form"},"merged_at":null,"closed_at":null}]]' ;;`,
        `  *) echo '{}' ;;`,
        "esac",
      ].join("\n"),
      (env, calls) => {
        const run = spawnSync(process.execPath, [retargetScript], {
          encoding: "utf8",
          env: {
            ...env,
            GH_REPO: thisRepository.name,
            DEFAULT_BRANCH: thisRepository.defaultBranch,
            MERGED_HEAD_REPOSITORY: thisRepository.name,
            MERGED_HEAD: "claude/p5-form",
            MERGED_BASE: "main",
            MERGED_AT: mergeOf413,
          },
        });
        expect([run.status, run.stderr]).toEqual([0, ""]);
        expect(run.stdout).toBe(
          [
            "#420 now targets main, the branch claude/p5-form merged into, and is open again.",
            "#254 now targets main, the branch claude/p5-form merged into.",
            "",
          ].join("\n"),
        );
        expect(readFileSync(calls, "utf8").split("\n")).toEqual([
          "api --paginate --slurp repos/sc30gsw/osechi-ui/pulls?state=all&base=claude%2Fp5-form&per_page=100",
          "api -X PATCH -f base=main repos/sc30gsw/osechi-ui/pulls/420",
          "api -X PATCH -f state=open repos/sc30gsw/osechi-ui/pulls/420",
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
        DEFAULT_BRANCH: "${{ github.event.repository.default_branch }}",
        MERGED_HEAD_REPOSITORY: "${{ github.event.pull_request.head.repo.full_name }}",
        MERGED_HEAD: "${{ github.event.pull_request.head.ref }}",
        MERGED_BASE: "${{ github.event.pull_request.base.ref }}",
        MERGED_AT: "${{ github.event.pull_request.merged_at }}",
      },
    });
  },
);

test(
  "a merged pull request whose head is the default branch, or a branch of a fork, retargets nothing, so a merge of main into a branch or a fork's release branch moves no pull request of this repository",
  { tags: ["rule:merged-parent-retargets-children"] },
  () => {
    const open = [pullRequest(260, "main"), pullRequest(261, "release")];
    expect(
      retargets(
        open,
        {
          headRepository: thisRepository.name,
          head: "main",
          base: "claude/x",
          mergedAt: mergeOf413,
        },
        thisRepository,
      ),
    ).toEqual([]);
    expect(
      retargets(
        open,
        {
          headRepository: "someone/osechi-ui",
          head: "release",
          base: "main",
          mergedAt: mergeOf413,
        },
        thisRepository,
      ),
    ).toEqual([]);
    expect(
      retargets(
        open,
        { headRepository: "", head: "release", base: "main", mergedAt: mergeOf413 },
        thisRepository,
      ),
    ).toEqual([]);
    expect(retargets(open, mergedParent("release", "main"), thisRepository)).toEqual([
      { number: 261, base: "main", reopen: false },
    ]);
  },
);

test(
  "the retarget script asks GitHub for no pull request when the merged head names no branch of this repository but the default one, or when the workflow gives no head repository",
  { tags: ["rule:merged-parent-retargets-children"] },
  async () => {
    const merged = {
      GH_REPO: thisRepository.name,
      DEFAULT_BRANCH: thisRepository.defaultBranch,
      MERGED_HEAD_REPOSITORY: thisRepository.name,
      MERGED_HEAD: "release",
      MERGED_BASE: "main",
      MERGED_AT: mergeOf413,
    };
    await withStandInGh("echo '[[]]'", (env, calls) => {
      const run = (given: Record<string, string | undefined>) => {
        const ran = spawnSync(process.execPath, [retargetScript], {
          encoding: "utf8",
          env: { ...env, ...merged, ...given },
        });
        const asked = existsSync(calls) ? readFileSync(calls, "utf8") : "";
        return { status: ran.status, stdout: ran.stdout, stderr: ran.stderr, asked };
      };

      expect(run({ MERGED_HEAD_REPOSITORY: undefined })).toMatchObject({
        status: 2,
        stderr: expect.stringContaining(
          "MERGED_HEAD_REPOSITORY, MERGED_HEAD, MERGED_BASE and MERGED_AT",
        ),
        asked: "",
      });
      expect(run({ MERGED_HEAD_REPOSITORY: "someone/osechi-ui" })).toEqual({
        status: 0,
        stdout:
          "someone/osechi-ui:release is not a branch of sc30gsw/osechi-ui other than main, so no pull request is retargeted.\n",
        stderr: "",
        asked: "",
      });
      expect(run({ MERGED_HEAD: "main", MERGED_BASE: "claude/x" })).toMatchObject({
        status: 0,
        asked: "",
      });
      expect(run({})).toMatchObject({
        status: 0,
        stderr: "",
        asked: expect.stringContaining("api"),
      });
    });
  },
);

test(
  "pre-push refuses a push to a branch whose pull request merged when the pushed commit holds the head that merged but not the merge, as the commits pushed to #239's branch after its merge did, and lets through a branch started again from the base, newer or older than the merge, on GitHub's recorded answer",
  { tags: ["rule:push-merged-branch-refused"] },
  async () => {
    const answered = () => ({ pullRequests: pullRequestsIn(JSON.parse(recorded)) });
    const restarted = {
      ...pushedAfterTheMerge,
      localSha: "5d9e33e9dabad7f8e670038d503d3b67d8147c2c",
      remoteSha: undefined,
    };
    const fromTheBase: Contains = (commit, pushed) =>
      commit === headOf239 || pushed === restarted.localSha;
    const onTheHead: Contains = (commit) => commit === headOf239;
    expect(mergedBranchProblems([pushedAfterTheMerge, restarted], answered, fromTheBase)).toEqual({
      refusals: [refusalOf239(pushedAfterTheMerge.localSha)],
      notes: [],
    });
    expect(
      mergedBranchProblems([{ ...pushedAfterTheMerge, remoteSha: undefined }], answered, onTheHead),
    ).toEqual({ refusals: [refusalOf239(pushedAfterTheMerge.localSha)], notes: [] });
    expect(mergedBranchProblems([restarted], answered, () => false)).toEqual({
      refusals: [],
      notes: [],
    });
    expect(
      mergedBranchProblems([pushedAfterTheMerge], answered, (commit) =>
        commit === headOf239 ? true : undefined,
      ),
    ).toEqual({
      refusals: [],
      notes: [
        `Note: this push goes ahead unchecked, since #239 from ${mergedBranch} merged into main as 632d38f, a commit this shallow checkout lacks, so it cannot tell whether the push holds that merge. Run git fetch --unshallow to have it checked.`,
      ],
    });
    expect(
      mergedBranchProblems(
        [pushedAfterTheMerge, { ...pushedAfterTheMerge, remoteRef: "refs/tags/v1" }],
        () => ({ pullRequests: [pullRequest(250, "main")] }),
        () => false,
      ),
    ).toEqual({ refusals: [], notes: [] });

    await withStandInGh("cat answer", (env, calls, root) => {
      const repository = join(root, "repository");
      const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
      const commit = (message: string) => {
        git("-C", repository, "commit", "--quiet", "--allow-empty", `--message=${message}`);
        return git("-C", repository, "rev-parse", "HEAD");
      };
      git("init", "--quiet", "--initial-branch=main", repository);
      const base = commit("base");
      git("-C", repository, "switch", "--quiet", "--create", mergedBranch);
      const head = commit("the pull request's head");
      git("-C", repository, "switch", "--quiet", "main");
      git("-C", repository, "merge", "--quiet", "--no-ff", "--message=merge #239", mergedBranch);
      const merge = git("-C", repository, "rev-parse", "HEAD");
      const startedAgain = commit("started again from main");
      git("-C", repository, "switch", "--quiet", mergedBranch);
      const afterTheMerge = commit("pushed after the merge");
      git("-C", repository, "switch", "--quiet", "--detach", base);
      const fromAnOlderBase = commit("started again from main before the merge");
      const answered = recorded.replace(headOf239, head);
      writeFileSync(join(root, "answer"), answered.replace(mergeOf239, merge));

      const run = pushChecked(env, { cwd: repository, localSha: afterTheMerge });
      expect([run.status, run.stderr]).toEqual([1, `${refusalOf239(afterTheMerge, merge)}\n`]);
      expect(readFileSync(calls, "utf8")).toBe(
        "api repos/sc30gsw/osechi-ui/pulls?head=sc30gsw%3Aclaude%2Fp3-14b-validation-timing&state=closed&per_page=100\n",
      );
      for (const owner of ["@sc30gsw", "sc30gsw"]) {
        const toSource = pushChecked(
          env,
          { cwd: repository, localSha: afterTheMerge },
          `https://source.tanstack.com/${owner}/osechi-ui.git`,
        );
        expect([toSource.status, toSource.stderr]).toEqual([run.status, run.stderr]);
      }
      for (const localSha of [startedAgain, fromAnOlderBase]) {
        expect(pushChecked(env, { cwd: repository, localSha })).toMatchObject({
          status: 0,
          stderr: "",
        });
      }
      writeFileSync(join(root, "answer"), answered);
      expect(pushChecked(env, { cwd: repository, localSha: afterTheMerge })).toMatchObject({
        status: 1,
        stderr: `${refusalOf239(afterTheMerge)}\n`,
      });
      writeFileSync(join(repository, ".git/shallow"), `${base}\n`);
      expect(pushChecked(env, { cwd: repository, localSha: afterTheMerge })).toMatchObject({
        status: 0,
        stderr: expect.stringMatching(
          /^Note: this push goes ahead unchecked, since #239 .* a commit this shallow checkout lacks/,
        ),
      });
      expect(pushChecked(env, { cwd: repository }, "/tmp/remote.git")).toMatchObject({
        status: 0,
        stderr: "",
      });
    });
    expect(readFileSync(hookFile, "utf8")).toBe(
      [
        "set -e",
        "pushed=$(cat)",
        `printf '%s\\n' "$pushed" | node scripts/check-push-to-main.ts`,
        `printf '%s\\n' "$pushed" | node scripts/check-push-fast-forward.ts`,
        `printf '%s\\n' "$pushed" | node scripts/check-pushed-fixes.ts`,
        `printf '%s\\n' "$pushed" | node scripts/check-push-merged-branch.ts "$2"`,
        `printf '%s\\n' "$pushed" | node scripts/check-pushed-records.ts "$1"`,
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
