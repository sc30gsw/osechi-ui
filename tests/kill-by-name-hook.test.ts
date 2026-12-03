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
  'echo "`pkill x`"',
  '"pkill" node',
  "echo $((1<<2))\npkill node",
  "ls # don't\npkill node\necho 'a'",
  "echo '<<EOF'\npkill node",
  "if pgrep -f vite >/dev/null; then pkill -f vite; fi",
  "if pgrep -f vite; then pkill -f vite; fi",
  "for i in 1 2; do pkill -f vite; done",
  "if pkill node; then :; fi",
  "if false; then :; elif pkill node; then :; fi",
  "if false; then :; else pkill node; fi",
  "while pkill node; do :; done",
  "until pkill node; do :; done",
  "time pkill vite",
  "time pkill node",
  "! pkill vite",
  "! pkill node",
  "nice -n 10 pkill node",
  "timeout -s KILL 5 pkill node",
  "sudo -u me pkill node",
  "pgrep -f vite 2>&1 | xargs kill",
  "pgrep -f vite | xargs -n 1 kill",
  "command -p pkill node",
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
  'git commit -m "docs: say why \\`pkill -f vite\\` is refused"',
  'gh pr create --body "It refuses \\`kill \\$(pgrep -f vite)\\` and \\`pkill -f vite\\`."',
  'echo "a \\`pkill x\\`"',
  "echo \"$(echo 'a; pkill x')\"",
  "git commit -m \"$(cat <<'EOF'\nrefuse pkill\nEOF\n)\"",
  "nice -n 10 ls; kill 1234",
  "echo done 2> pkill",
  "ps aux | grep vite | awk '{print $2}' | xargs kill",
  "command -v pkill",
  "command -V killall",
  "type pkill",
];

function hookOn(command: string): { status: number | null; said: string } {
  const run = spawnSync(process.execPath, [join(repositoryRoot, hook)], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    encoding: "utf8",
  });
  return { status: run.status, said: run.stderr };
}

test.each(refused)(
  "the Bash hook refuses %j and says to stop processes by pid",
  { tags: ["rule:agent-stops-processes-it"] },
  (command) => {
    const { status, said } = hookOn(command);

    expect(status).toBe(2);
    expect(said).toContain(byPid);
  },
);

test.each(allowed)("the Bash hook lets %j run", (command) => {
  expect(hookOn(command)).toEqual({ status: 0, said: "" });
});
