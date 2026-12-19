import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { commitsAhead, leftBehindMessage } from "#/scripts/merged-head.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { catalogVitePlus, workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const script = join(repositoryRoot, "scripts/check-merged-head.ts");
const workflow = ".github/workflows/merged-head.yml";
const merged = "c9475ad0000000000000000000000000000000aa";
const tip = "0516e06000000000000000000000000000000bbb";
const repository = {
  GH_REPO: "sc30gsw/osechi-ui",
  MERGED_HEAD_REPOSITORY: "sc30gsw/osechi-ui",
  MERGED_HEAD: "claude/p2-receipts-fresh",
  MERGED_HEAD_SHA: merged,
};
const ahead = JSON.stringify({
  ahead_by: 1,
  commits: [{ sha: tip, commit: { message: "fix(rules): tag the text job tests\n\nBody." } }],
});

function runWith(answers: string, env: Record<string, string> = repository) {
  return inTemporaryTree({ "bin/.keep": "" }, (root) => {
    const calls = join(root, "calls");
    writeFileSync(join(root, "bin/gh"), `#!/bin/sh\necho "$*" >> ${calls}\n${answers}\n`, {
      mode: 0o755,
    });
    const run = spawnSync(process.execPath, [script], {
      encoding: "utf8",
      env: { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}`, ...env },
    });
    return { run, calls: existsSync(calls) ? readFileSync(calls, "utf8") : "" };
  });
}

const refAnswer = (sha: string) =>
  `  *"git/ref/heads/"*) printf '%s\\n' '{"object":{"sha":"${sha}"}}' ;;`;
const answering = (...cases: string[]) =>
  ['case "$*" in', ...cases, `  *) echo '{}' ;;`, "esac"].join("\n");

test(
  "names each commit a merged pull request's branch holds beyond the head that merged",
  { tags: ["rule:merged-head-complete"] },
  () => {
    expect(commitsAhead(JSON.parse(ahead))).toEqual(["0516e06 fix(rules): tag the text job tests"]);
    expect(commitsAhead({ ahead_by: 0, commits: [] })).toEqual([]);
    expect(() => commitsAhead({ ahead_by: 1 })).toThrow("no list of commits");
    expect(
      leftBehindMessage({ branch: "topic", merged, commits: ["0516e06 a", "1111111 b"] }),
    ).toContain(
      "topic holds 2 commits the pull request did not merge, pushed after the head c9475ad",
    );
  },
);

test(
  "fails when the branch tip is beyond the merged head, passes when it is the merged head, was deleted or is a fork's",
  { tags: ["rule:merged-head-complete"] },
  async () => {
    const left = await runWith(
      answering(refAnswer(tip), `  *"compare/${merged}...${tip}"*) printf '%s\\n' '${ahead}' ;;`),
    );
    expect([left.run.status, left.run.stdout]).toEqual([1, ""]);
    expect(left.run.stderr).toContain("0516e06 fix(rules): tag the text job tests");
    expect(left.calls).toContain("git/ref/heads/claude%2Fp2-receipts-fresh");

    const same = await runWith(answering(refAnswer(merged)));
    expect([same.run.status, same.run.stderr]).toEqual([0, ""]);
    expect(same.calls).not.toContain("compare");

    const deleted = await runWith('echo "gh: Not Found (HTTP 404)" >&2\nexit 1');
    expect([deleted.run.status, deleted.run.stderr]).toEqual([0, ""]);

    const unreadable = await runWith('echo "gh: Bad credentials (HTTP 401)" >&2\nexit 1');
    expect(unreadable.run.status).not.toBe(0);

    const fork = await runWith("exit 1", {
      ...repository,
      MERGED_HEAD_REPOSITORY: "someone/osechi-ui",
    });
    expect([fork.run.status, fork.calls]).toEqual([0, ""]);

    const unset = await runWith("exit 1", { ...repository, MERGED_HEAD_SHA: "" });
    expect([unset.run.status, unset.calls]).toEqual([2, ""]);
  },
);

test(
  "the merged head workflow runs on every closing, reads the pull request's head from the event into the environment, and holds no write scope",
  { tags: ["rule:merged-head-complete"] },
  () => {
    const { on, permissions, jobs = {} } = workflowAt(workflow);
    const steps = jobs.complete?.steps ?? [];

    expect(Object.keys(jobs)).toEqual(["complete"]);
    expect(on).toEqual({ pull_request: { types: ["closed"] } });
    expect(permissions).toEqual({ contents: "read" });
    expect(jobs.complete?.permissions).toEqual({ contents: "read" });
    expect(jobs.complete?.if).toBe("${{ github.event.pull_request.merged }}");
    expect(steps[1]).toEqual({
      uses: "voidzero-dev/setup-vp@v1.22.0",
      with: { version: catalogVitePlus(), "node-version-file": "package.json" },
    });
    expect(steps[2]?.run).toBe("node scripts/check-merged-head.ts");
    expect(steps[2]?.env).toEqual({
      GH_TOKEN: "${{ github.token }}",
      GH_REPO: "${{ github.repository }}",
      MERGED_HEAD_REPOSITORY: "${{ github.event.pull_request.head.repo.full_name }}",
      MERGED_HEAD: "${{ github.event.pull_request.head.ref }}",
      MERGED_HEAD_SHA: "${{ github.event.pull_request.head.sha }}",
    });
    expect(steps.some(({ run }) => run?.includes("${{"))).toBe(false);
  },
);
