import { spawnSync } from "node:child_process";

export function isRunning(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) throw new Error(`${pid} is not a process id.`);
  const { error, stdout } = spawnSync("ps", ["-o", "stat=", "-p", String(pid)], {
    encoding: "utf8",
  });
  if (error) throw error;
  const state = stdout.trim();
  return state !== "" && !state.startsWith("Z");
}
