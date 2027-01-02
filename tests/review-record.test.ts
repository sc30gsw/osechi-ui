import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { git as gitIn } from "#/scripts/git.ts";
import { composeBody } from "#/scripts/pull-request-body.ts";
import { keepRulesPassed, recordedReviewLines } from "#/scripts/review-record.ts";
import { title } from "#/tests/pull-request-text-cases.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const parts = { "specification.md": "Spec.", "scope.md": "Scope.", "verification.md": "Ran." };
const counts = ["--fixed", "2", "--follow-up", "1", "--dismissed", "0"];

function record(cwd: string, ...args: string[]) {
  return spawnSync(process.execPath, [join(repositoryRoot, "scripts/record-review.ts"), ...args], {
    cwd,
    encoding: "utf8",
  });
}

async function inReviewedRepository(
  run: (at: {
    root: string;
    checkout: string;
    commit: (text: string) => string;
    verification: () => Promise<string | undefined>;
  }) => Promise<void>,
): Promise<void> {
  const files = Object.fromEntries(
    Object.entries(parts).map(([file, text]) => [`body/${file}`, text]),
  );
  await inTemporaryTree({ ...files, "code/a.ts": "0" }, async (tree) => {
    const root = join(tree, "code");
    const git = (...args: string[]) => gitIn(args, { cwd: root }).trim();
    const commit = (text: string) => {
      writeFileSync(join(root, "a.ts"), text);
      git("add", "a.ts");
      git("-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-qm", text);
      return git("rev-parse", "HEAD");
    };
    git("init", "-q", "-b", "change");
    git("update-ref", "refs/remotes/origin/main", commit("base"));
    const checkout = join(tree, "checkout");
    git("worktree", "add", "-q", "--detach", checkout, commit("reviewed"));
    const verification = async () =>
      (await composeBody(title, join(tree, "body"), recordedReviewLines(root))).body.split(
        "## Verification\n\n",
      )[1];
    await run({ root, checkout, commit, verification });
  });
}

test("the body names the commit that the review's checkout held, also after later commits, and the newest review once it is recorded", async () => {
  await inReviewedRepository(async ({ root, checkout, commit, verification }) => {
    const reviewed = gitIn(["rev-parse", "HEAD"], { cwd: checkout }).slice(0, 9);
    const later = commit("later");
    expect(await verification()).toBe("Ran.\n");

    keepRulesPassed(checkout);
    expect(record(checkout, "comment-sicko").status).toBe(0);
    expect(record(checkout, "Thermos", ...counts).status).toBe(0);
    expect(await verification()).toBe(
      `Ran.\n\n- comment-sicko: clean at ${reviewed}\n- Thermos: no Medium or higher at ${reviewed} (fixed 2, follow-up 1, dismissed 0)\n`,
    );

    gitIn(["checkout", "-q", "--detach", later], { cwd: checkout });
    keepRulesPassed(checkout);
    record(checkout, "comment-sicko");
    expect(await verification()).toContain(`comment-sicko: clean at ${later.slice(0, 9)}\n`);
    expect(await verification()).toContain(`Medium or higher at ${reviewed} `);

    gitIn(["update-ref", "refs/remotes/origin/main", later], { cwd: root });
    expect(await verification()).toBe("Ran.\n");

    gitIn(["update-ref", "-d", "refs/remotes/origin/main"], { cwd: root });
    await expect(verification()).rejects.toThrow("origin/main");
  });
});

test("a review is recorded only in a checkout that holds one commit and nothing else, and Thermos only with its counts", async () => {
  await inReviewedRepository(async ({ root, checkout, verification }) => {
    expect(record(root, "comment-sicko")).toMatchObject({
      status: 1,
      stderr: expect.stringContaining("This checkout is on a branch"),
    });
    expect(record(checkout, "Thermos")).toMatchObject({
      status: 2,
      stderr: expect.stringContaining("--dismissed <n>"),
    });
    keepRulesPassed(checkout);
    writeFileSync(join(checkout, "a.ts"), "edited");
    expect(record(checkout, "comment-sicko")).toMatchObject({
      status: 1,
      stderr: expect.stringContaining("changes that are in no commit"),
    });
    expect(await verification()).toBe("Ran.\n");
  });
});

test("a review is recorded only on a commit that the rules tests passed on", async () => {
  await inReviewedRepository(async ({ checkout, commit }) => {
    const refused = {
      status: 1,
      stderr: expect.stringContaining("The rules tests have not passed on this commit"),
    };
    expect(record(checkout, "comment-sicko")).toMatchObject(refused);
    keepRulesPassed(checkout);
    expect(record(checkout, "comment-sicko").status).toBe(0);

    gitIn(["checkout", "-q", "--detach", commit("later")], { cwd: checkout });
    expect(record(checkout, "comment-sicko")).toMatchObject(refused);
  });
});
