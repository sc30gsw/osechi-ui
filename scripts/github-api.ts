import { spawnSync } from "node:child_process";

export function ghApiJson(
  endpoint: string,
  flags: readonly string[] = [],
  timeout?: number,
): unknown {
  const run = spawnSync("gh", ["api", ...flags, endpoint], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
    timeout,
  });
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`gh api ${endpoint} failed: ${run.error?.message ?? run.stderr.trim()}`);
  }
  return JSON.parse(run.stdout);
}

export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}
