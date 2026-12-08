import { describe, expect, test } from "vite-plus/test";
import { hookOn, howTheHookRuns } from "#/tests/support/bash-hook.ts";

const hook = "scripts/refuse-git-stash.mjs";
const sharedStashes =
  "git stash keeps one list of stashes for every worktree of the repository, so another agent can pop or drop what you stash, and you can pop theirs. Commit work in progress to your own branch, and to run another commit, add a worktree of it with git worktree add.";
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
  "git ${GIT_OPTS:--C .} stash",
  "git ${GIT_OPTS:-${MORE:--C .}} stash",
  "echo ${GIT_OPTS:-$(git stash)}",
  "cat ${STASH_REPORT:-<(git stash list)}",
  "cat ${X:->(git stash)}",
  "echo $${; git stash",
  'git "$@" stash',
  "git $(echo --namespace) -h stash",
  'git ${NS:-"--namespace"} -h stash',
  "git $OPTS --help stash",
  "git -C . --help stash",
  'D=". --namespace"; git -C $D -h stash',
  'NS="x --namespace"; git --namespace=$NS -h stash',
  'C="a.b=c --namespace"; git -c $C -h stash',
  "Y=namespace; git --$Y -h stash",
  "git --$(echo namespace) -h stash",
  "git $@ stash",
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
  "git --help stash",
  "git -h stash",
  "echo ${X:-a<b}",
  'cat "${X:-<(git stash)}"',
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
      expect(hookOn(hook, command)).toEqual({ status: 2, said: `Refused: ${sharedStashes}\n` });
    },
  );

  test.each(allowed)("the git stash hook lets %j run", (command) => {
    expect(hookOn(hook, command)).toEqual({ status: 0, said: "" });
  });
});
