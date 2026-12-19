import { globSync } from "node:fs";
import { matchesGlob } from "node:path";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export function e2eFilesOf(tests: string | readonly string[]): string[] {
  const globs = [tests].flat();
  const excluded = globs.filter((glob) => glob.startsWith("!")).map((glob) => glob.slice(1));
  return globSync(
    globs.filter((glob) => !glob.startsWith("!")),
    { cwd: repositoryRoot },
  ).filter((file) => !excluded.some((glob) => matchesGlob(file, glob)));
}
