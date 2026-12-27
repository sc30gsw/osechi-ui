import { existsSync, globSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Manifest } from "#/scripts/repository.ts";

function buildsWithAScript(manifest: string): boolean {
  const { scripts } = JSON.parse(readFileSync(manifest, "utf8")) as Manifest;
  return scripts?.build !== undefined;
}

export function buildOutputsIn(root: string): string[] {
  return globSync("{packages,apps}/*/package.json", { cwd: root })
    .filter((manifest) => buildsWithAScript(join(root, manifest)))
    .map((manifest) => join(root, dirname(manifest), "dist"))
    .filter((output) => existsSync(output))
    .sort();
}

export const cachedBuildArguments = ["run", "--cache", "-r", "build"];

export function removeBuildOutputs(root: string): void {
  for (const output of buildOutputsIn(root)) rmSync(output, { recursive: true, force: true });
}

export function inTheCacheKey(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const keyed: NodeJS.ProcessEnv = { ...env, NODE_ENV: "production" };
  delete keyed.NODE_OPTIONS;
  return keyed;
}
