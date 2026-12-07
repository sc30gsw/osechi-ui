import { commandsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const gitOptionsWithAnArgument = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--config-env",
  "--attr-source",
]);
const asksForHelp = new Set(["--help", "-h"]);
const expandsUnseen = /^(?:\$.*)?$/;
const sharedStashes =
  "git stash keeps one list of stashes for every worktree of the repository, so another agent can pop or drop what you stash, and you can pop theirs. Commit work in progress to your own branch, and to run another commit, add a worktree of it with git worktree add.";

function subcommandOf(args) {
  let afterAnUnseenWord = false;
  for (let at = 0; at < args.length; at++) {
    if (gitOptionsWithAnArgument.has(args[at])) at++;
    else if (asksForHelp.has(args[at]) && !afterAnUnseenWord) return undefined;
    else if (expandsUnseen.test(args[at])) afterAnUnseenWord = true;
    else if (!args[at].startsWith("-")) return args[at];
  }
  return undefined;
}

refuseBashCommandWhen((command) =>
  commandsOf(command)
    .flat()
    .some(({ name, args }) => name === "git" && subcommandOf(args) === "stash")
    ? sharedStashes
    : undefined,
);
