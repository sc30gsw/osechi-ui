import { commandsOf, gitCallsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const sharedStashes =
  "git stash keeps one list of stashes for every worktree of the repository, so another agent can pop or drop what you stash, and you can pop theirs. Commit work in progress to your own branch, and to run another commit, add a worktree of it with git worktree add.";

refuseBashCommandWhen((command) =>
  gitCallsOf(commandsOf(command).flat()).some(({ subcommand }) => subcommand === "stash")
    ? sharedStashes
    : undefined,
);
