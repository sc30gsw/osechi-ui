import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const hook = "scripts/refuse-kill-by-name.mjs";
const byPid = "Stop only the processes you started, by pid";
const refused = [
  'pkill -f "^node dist/server/node.js"',
  "sleep 3; /usr/bin/killall node",
  "cd apps/playground && sudo pkill node",
  "timeout 5 pkill -f vite",
  "PORT=1 pkill -f vite",
  "kill $(pgrep -f vite)",
  'kill -9 "$(pgrep -f "vp dev")"',
  "kill `pidof node`",
  "pgrep -f vite | xargs kill",
];
const allowed = [
  "kill 1234",
  "kill -TERM 1234 5678",
  'grep -n "pkill" AGENTS.md',
  "rg 'pkill|killall' scripts",
  "echo pkill",
  "ps aux | grep killall",
  "pgrep -af vite; kill 1234",
  'git commit -m "refuse pkill"',
  "cat > message.txt <<'EOF'\npkill -f vite\nEOF\ngit status",
  "# pkill later\nls",
];

function hookOn(command: string): { status: number | null; said: string } {
  const run = spawnSync(process.execPath, [join(repositoryRoot, hook)], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    encoding: "utf8",
  });
  return { status: run.status, said: run.stderr };
}

test.each(refused)("the Bash hook refuses %j and says to stop processes by pid", (command) => {
  const { status, said } = hookOn(command);

  expect(status).toBe(2);
  expect(said).toContain(byPid);
});

test.each(allowed)("the Bash hook lets %j run", (command) => {
  expect(hookOn(command)).toEqual({ status: 0, said: "" });
});
