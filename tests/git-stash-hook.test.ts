import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const hook = "scripts/refuse-git-stash.mjs";
const onYourBranch = "Commit work in progress to your own branch";
const refused = [
  "git stash",
  "git stash push -m wip",
  "git stash pop",
  "git stash apply stash@{0}",
  "git stash drop",
  "git stash list",
  "git -C ../other stash pop",
  "git -c stash.showPatch=true stash show",
  "git --git-dir .git --work-tree . stash",
  "git --no-pager stash list",
  "/usr/bin/git stash",
  '"git" stash',
  "git add -A && git stash",
  "cd apps/playground; git stash; vp test",
  'echo "$(git stash)"',
  "echo `git stash`",
  "sudo -u me git stash",
  "if git stash; then git stash pop; fi",
  "ls # stash it\ngit stash",
];
const allowed = [
  "git status",
  'git commit -m "never git stash"',
  "echo git stash",
  'grep -n "git stash" AGENTS.md',
  "git log --grep stash",
  "git help stash",
  "git -C stash status",
  "git -c alias.x=stash status",
  "# git stash\ngit status",
  "cat > note.md <<'EOF'\ngit stash\nEOF\ngit status",
  "git worktree add ../base origin/main",
];

function hookOn(command: string): { status: number | null; said: string } {
  const run = spawnSync(process.execPath, [join(repositoryRoot, hook)], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    encoding: "utf8",
  });
  return { status: run.status, said: run.stderr };
}

test.each(refused)(
  "the git stash hook refuses %j and says to commit work in progress to your own branch",
  { tags: ["rule:agent-runs-no-git-stash"] },
  (command) => {
    const { status, said } = hookOn(command);

    expect(status).toBe(2);
    expect(said).toContain(onYourBranch);
  },
);

test.each(allowed)("the git stash hook lets %j run", (command) => {
  expect(hookOn(command)).toEqual({ status: 0, said: "" });
});
