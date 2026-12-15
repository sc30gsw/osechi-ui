import { spawnSync } from "node:child_process";

export function ghApiJson(args: readonly string[]): unknown {
  const endpoint = args.at(-1);
  const run = spawnSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`gh api ${endpoint} failed: ${run.error?.message ?? run.stderr.trim()}`);
  }
  return JSON.parse(run.stdout);
}
