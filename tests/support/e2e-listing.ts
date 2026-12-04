import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { repositoryRoot } from "#/tests/support/workspace.ts";

type ListedPair = { file: string; title: string; target: string; kind: string };
export type E2eListing = { pairs: readonly ListedPair[] } | { refused: string };

function e2e(args: readonly string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(join(repositoryRoot, "node_modules/.bin/e2e"), args, {
    cwd: repositoryRoot,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, E2E_TELEMETRY_DISABLED: "1" },
  });
}

function isPair(value: unknown): value is ListedPair {
  if (typeof value !== "object" || value === null) return false;
  return ["file", "title", "target", "kind"].every(
    (key) => typeof Reflect.get(value, key) === "string",
  );
}

function pairsIn(output: string): ListedPair[] | undefined {
  try {
    const pairs: unknown = Reflect.get(JSON.parse(output), "pairs");
    return Array.isArray(pairs) && pairs.every(isPair) ? pairs : undefined;
  } catch {
    return undefined;
  }
}

export function e2eListing(args: readonly string[]): E2eListing {
  const run = e2e(["list", ...args, "--reporter", "json"]);
  const pairs = run.status === 0 ? pairsIn(run.stdout) : undefined;
  return pairs === undefined ? { refused: `${run.stderr}${run.stdout}`.trim() } : { pairs };
}
