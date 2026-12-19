import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  keptWorkflows,
  type BranchRun,
  runsIn,
  runsToCancel,
} from "#/scripts/closed-pull-request-runs.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { events, pullRequestEvent } from "#/tests/support/triggers.ts";
import { notifierWorkflows } from "#/tests/support/workflow-concurrency.ts";
import { workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot, workflowFiles } from "#/tests/support/workspace.ts";

const cancelScript = join(repositoryRoot, "scripts/cancel-closed-runs.ts");
const cancelWorkflow = ".github/workflows/cancel-closed-runs.yml";
const thisRepository = { name: "sc30gsw/osechi-ui", defaultBranch: "main" };
const branch = "claude/project-thread-315pi0";
const closedAt = "2026-12-19T10:05:56Z";
const closed = { headRepository: thisRepository.name, head: branch, closedAt };
const ownRun = 900;

const checkPath = ".github/workflows/ci.yml";

function run(
  id: number,
  createdAt: string,
  runBranch = branch,
  over: Partial<BranchRun> = {},
): BranchRun {
  return {
    id,
    branch: runBranch,
    repository: thisRepository.name,
    path: checkPath,
    createdAt,
    ...over,
  };
}

const runs = [
  run(1, "2026-12-19T08:40:00Z"),
  run(2, "2026-12-19T10:05:55Z"),
  run(3, closedAt),
  run(4, "2026-12-19T10:05:57Z"),
  run(ownRun, "2026-12-19T09:00:00Z"),
  run(5, "2026-12-19T08:41:00Z", "claude/another-branch"),
  run(6, "2026-12-19T08:42:00Z", "main"),
  run(7, "2026-12-19T08:43:00Z", branch, { repository: "someone/osechi-ui" }),
  run(8, "2026-12-19T08:44:00Z", branch, { path: ".github/workflows/evidence-video-pr.yml" }),
];

test(
  "a pull request that closes cancels each run of its branch that began before it closed, and no run the closing began, no run of another branch or of a fork's branch of the same name, no run of the evidence notice, and not the run that cancels",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  () => {
    expect(runsToCancel(runs, closed, thisRepository, ownRun)).toEqual([1, 2]);
    expect(
      runsToCancel(
        [run(1, "2026-12-19T08:40:00Z"), run(1, "2026-12-19T08:40:00Z")],
        closed,
        thisRepository,
        ownRun,
      ),
    ).toEqual([1]);
  },
);

test(
  "a pull request from a fork, or from the default branch, cancels no run, since its branch name may belong to a run that is not its own",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  () => {
    const fork = { ...closed, headRepository: "someone/osechi-ui" };
    const onMain = { ...closed, head: "main" };
    const mainRuns = [run(9, "2026-12-19T08:40:00Z", "main")];
    expect(runsToCancel(runs, fork, thisRepository, ownRun)).toEqual([]);
    expect(runsToCancel(mainRuns, onMain, thisRepository, ownRun)).toEqual([]);
  },
);

test(
  "GitHub's pages of runs are read, and an answer that is no page of runs or holds an entry that is no run is refused",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  () => {
    const entry = {
      id: 1,
      head_branch: branch,
      head_repository: { full_name: thisRepository.name },
      path: checkPath,
      created_at: closedAt,
      name: "CI",
    };
    expect(runsIn([{ workflow_runs: [entry] }, { workflow_runs: [] }])).toEqual([run(1, closedAt)]);
    expect(() => runsIn({})).toThrow("not a list of pages of runs");
    expect(() => runsIn([{}])).toThrow("no list of runs");
    expect(() => runsIn([{ workflow_runs: [{ id: "1" }] }])).toThrow("not a workflow run");
  },
);

function withStandInGh(script: string, inspect: (env: NodeJS.ProcessEnv, calls: string) => void) {
  return inTemporaryTree({ "bin/.keep": "" }, (root) => {
    const calls = join(root, "calls");
    writeFileSync(join(root, "bin/gh"), `#!/bin/sh\necho "$*" >> ${calls}\n${script}\n`, {
      mode: 0o755,
    });
    return inspect({ ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }, calls);
  });
}

const page = (...ids: number[]) =>
  JSON.stringify([
    {
      workflow_runs: ids.map((id) => ({
        id,
        head_branch: branch,
        head_repository: { full_name: thisRepository.name },
        path: checkPath,
        created_at: "2026-12-19T08:40:00Z",
      })),
    },
  ]);

const closedEnvironment = {
  GH_REPO: thisRepository.name,
  DEFAULT_BRANCH: thisRepository.defaultBranch,
  CLOSED_HEAD_REPOSITORY: thisRepository.name,
  CLOSED_HEAD: branch,
  CLOSED_AT: closedAt,
  GITHUB_RUN_ID: String(ownRun),
};

test(
  "the script asks for the runs of the branch in each active state, cancels each one, goes on past one that GitHub will not cancel, and asks for nothing when it lacks the closed pull request or the pull request is not from a branch of this repository",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  async () => {
    await withStandInGh(
      [
        'case "$*" in',
        "*pulls*) echo '[]';;",
        `*status=queued*) echo '${page(11, ownRun)}';;`,
        `*status=in_progress*) echo '${page(12)}';;`,
        "*/runs/12/cancel*) echo 'Cannot cancel a workflow run that is completed' >&2; exit 1;;",
        "*/cancel*) ;;",
        "*) echo '[{\"workflow_runs\":[]}]';;",
        "esac",
      ].join("\n"),
      (env, calls) => {
        const ran = spawnSync(process.execPath, [cancelScript], {
          encoding: "utf8",
          env: { ...env, ...closedEnvironment },
        });
        expect([ran.status, ran.stderr]).toEqual([0, ""]);
        expect(ran.stdout).toContain("Cancelled run 11 of");
        expect(ran.stdout).toContain("Left run 12 of");
        expect(ran.stdout).not.toContain(`run ${ownRun}`);
        const asked = readFileSync(calls, "utf8").split("\n");
        const branchQuery = `branch=${encodeURIComponent(branch)}`;
        for (const status of ["queued", "in_progress", "waiting", "pending", "requested"]) {
          expect(asked).toContain(
            `api --paginate --slurp repos/sc30gsw/osechi-ui/actions/runs?${branchQuery}&status=${status}&per_page=100`,
          );
        }
        expect(asked).toContain("api -X POST repos/sc30gsw/osechi-ui/actions/runs/11/cancel");
        expect(asked).toContain("api -X POST repos/sc30gsw/osechi-ui/actions/runs/12/cancel");
        expect(asked.some((call) => call.includes(`/runs/${ownRun}/`))).toBe(false);
      },
    );
    await withStandInGh("echo '[]'", (env, calls) => {
      const attempt = (given: Record<string, string | undefined>) => {
        const ran = spawnSync(process.execPath, [cancelScript], {
          encoding: "utf8",
          env: { ...env, ...closedEnvironment, ...given },
        });
        return { status: ran.status, asked: existsSync(calls) ? readFileSync(calls, "utf8") : "" };
      };
      expect(attempt({ CLOSED_AT: undefined })).toEqual({ status: 2, asked: "" });
      expect(attempt({ CLOSED_HEAD_REPOSITORY: "someone/osechi-ui" })).toEqual({
        status: 0,
        asked: "",
      });
      expect(attempt({ CLOSED_HEAD: "main" })).toEqual({ status: 0, asked: "" });
    });
  },
);

test(
  "the workflow runs once when a pull request closes, merged or not, from a branch of this repository, in one job that may write actions and reads the repository, and runs the script from the default branch",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  () => {
    const { on, jobs = {}, concurrency } = workflowAt(cancelWorkflow);
    expect(on).toEqual({ pull_request: { types: ["closed"] } });
    expect(concurrency).toBeUndefined();
    expect(Object.keys(jobs)).toEqual(["cancel"]);
    const { if: when, permissions, steps = [] } = jobs.cancel ?? {};
    expect(when).toBe("${{ github.event.pull_request.head.repo.full_name == github.repository }}");
    expect(permissions).toEqual({ contents: "read", actions: "write" });
    expect(steps[0]).toMatchObject({
      uses: expect.stringContaining("actions/checkout"),
      with: { ref: "${{ github.event.repository.default_branch }}" },
    });
    expect(steps.at(-1)).toEqual({
      run: "node scripts/cancel-closed-runs.ts",
      env: {
        GH_TOKEN: "${{ github.token }}",
        GH_REPO: "${{ github.repository }}",
        DEFAULT_BRANCH: "${{ github.event.repository.default_branch }}",
        CLOSED_HEAD_REPOSITORY: "${{ github.event.pull_request.head.repo.full_name }}",
        CLOSED_HEAD: "${{ github.event.pull_request.head.ref }}",
        CLOSED_AT: "${{ github.event.pull_request.closed_at }}",
      },
    });
  },
);

test(
  "a branch that an open pull request still has as its head cancels no run, since the runs may be that pull request's, and a closing whose every cancel fails fails the job, so a lost permission is seen",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  async () => {
    await withStandInGh(
      ['case "$*" in', "*pulls*) echo '[{\"number\":5}]';;", "*) echo '[]';;", "esac"].join("\n"),
      (env, calls) => {
        const ran = spawnSync(process.execPath, [cancelScript], {
          encoding: "utf8",
          env: { ...env, ...closedEnvironment },
        });
        expect(ran.status).toBe(0);
        expect(ran.stdout).toContain("still the head of an open pull request");
        expect(readFileSync(calls, "utf8").split("\n")).toEqual([
          `api repos/sc30gsw/osechi-ui/pulls?state=open&head=sc30gsw%3A${encodeURIComponent(branch)}&per_page=1`,
          "",
        ]);
      },
    );
    await withStandInGh(
      [
        'case "$*" in',
        "*pulls*) echo '[]';;",
        `*status=queued*) echo '${page(11)}';;`,
        "*/cancel*) echo 'Resource not accessible by integration' >&2; exit 1;;",
        "*) echo '[{\"workflow_runs\":[]}]';;",
        "esac",
      ].join("\n"),
      (env) => {
        const ran = spawnSync(process.execPath, [cancelScript], {
          encoding: "utf8",
          env: { ...env, ...closedEnvironment },
        });
        expect(ran.status).toBe(1);
        expect(ran.stdout).toContain("Resource not accessible by integration");
      },
    );
  },
);

test(
  "the runs kept from the cancelling are every workflow that sends a notice for each pull request event, so a closing cannot stop a notice that the owner's bot waits for",
  { tags: ["rule:closed-pull-request-runs-cancelled"] },
  () => {
    const notices = Object.keys(notifierWorkflows).filter(
      (file) =>
        workflowFiles.includes(file) &&
        events(workflowAt(file).on).includes(pullRequestEvent) &&
        JSON.stringify(workflowAt(file).on) !==
          JSON.stringify({ pull_request: { types: ["closed"] } }),
    );
    expect(notices).not.toEqual([]);
    expect(keptWorkflows).toEqual(notices);
  },
);
