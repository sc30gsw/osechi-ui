import { commandsOf, refuseBashCommandWhen } from "#/scripts/bash-hook.mjs";

const byName = new Set(["pkill", "killall"]);
const finders = new Set(["pgrep", "pidof"]);
const byPid =
  "so it can stop another agent's processes or another worktree's server. Stop only the processes you started, by pid: keep the pid when you start one, with $! in the shell, and run kill <pid>.";

function reasonOf(command) {
  for (const commands of commandsOf(command)) {
    const names = commands.map(({ name }) => name);
    const named = [...byName].find((name) => names.includes(name));
    if (named !== undefined) return `${named} stops every process whose name matches`;
    const finder = [...finders].find((name) => names.includes(name));
    if (finder !== undefined && names.includes("kill")) {
      return `kill with the pids ${finder} finds stops every process whose name matches`;
    }
  }
  return undefined;
}

refuseBashCommandWhen((command) => {
  const reason = reasonOf(command);
  return reason === undefined ? undefined : `${reason}, ${byPid}`;
});
