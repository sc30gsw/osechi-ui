import { describe, expect, test } from "vite-plus/test";
import { hookOn, howTheHookRuns } from "#/tests/support/bash-hook.ts";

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
  "git $OPTS stash",
  "git ${OPTS} stash",
  "git $(echo) stash",
  "git `echo` stash",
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

describe(`${hook}, ${howTheHookRuns}`, () => {
  test.each(refused)(
    "the git stash hook refuses %j and says to commit work in progress to your own branch",
    { tags: ["rule:agent-runs-no-git-stash"] },
    (command) => {
      const { status, said } = hookOn(hook, command);

      expect(status).toBe(2);
      expect(said).toContain(onYourBranch);
    },
  );

  test.each(allowed)("the git stash hook lets %j run", (command) => {
    expect(hookOn(hook, command)).toEqual({ status: 0, said: "" });
  });
});
