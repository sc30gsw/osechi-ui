import { commandsOf, gitCallsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const sharedStashes =
  "Commit work in progress to your own branch, and to run another commit, add a worktree of it with git worktree add.";

refuseBashCommandWhen((command) =>
  gitCallsOf(commandsOf(command).flat()).some(({ subcommand }) => subcommand === "stash")
    ? sharedStashes
    : undefined,
);
