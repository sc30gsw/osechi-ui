import { execFile } from "node:child_process";
import { join } from "node:path";
import { repositoryRoot } from "#/tests/support/workspace.ts";

type ListedPair = { file: string; title: string; target: string; kind: string };
export type E2eListing = { pairs: readonly ListedPair[] } | { refused: string };

type Finished = { failed: boolean; stdout: string; stderr: string };

function e2e(args: readonly string[]): Promise<Finished> {
  return new Promise((resolve) => {
    execFile(
      join(repositoryRoot, "node_modules/.bin/e2e"),
      args,
      {
        cwd: repositoryRoot,
        encoding: "utf8",
        maxBuffer: 32 * 1024 * 1024,
        env: { ...process.env, E2E_TELEMETRY_DISABLED: "1" },
      },
      (error, stdout, stderr) => resolve({ failed: error !== null, stdout, stderr }),
    );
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

export async function e2eListing(args: readonly string[]): Promise<E2eListing> {
  const run = await e2e(["list", ...args, "--reporter", "json"]);
  const pairs = run.failed ? undefined : pairsIn(run.stdout);
  return pairs === undefined ? { refused: `${run.stderr}${run.stdout}`.trim() } : { pairs };
}
