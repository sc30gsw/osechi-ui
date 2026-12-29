import { globSync, readFileSync } from "node:fs";
import { join, matchesGlob, relative } from "node:path";
import { withoutTypeImports } from "#/scripts/import-closure.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { formalSkillPrefix } from "#/scripts/skill-prefixes.ts";
import { fileNamedBy, posix } from "#/scripts/subpath.ts";

export { formalModels, type FormalModel } from "#/scripts/formal-models.ts";

export const modelFilePatterns = ["**/*.tla", "**/*.tla.ts", "**/*.cfg"] as const;
const formalSkillFiles = `.agents/skills/${formalSkillPrefix}*/**`;

export function isModelFile(path: string): boolean {
  return modelFilePatterns.some((pattern) => matchesGlob(path, pattern));
}

export function isFormalVerificationFile(path: string): boolean {
  return isModelFile(path) || matchesGlob(path, formalSkillFiles);
}

const modelsAndReplays = ["formal/**/*.tla.ts", "tests/support/formal-*successors.ts"];
const importedFile = /\bfrom\s*["']([^"']+)["']/g;

function filesImportedBy(file: string): string[] {
  const source = withoutTypeImports(readFileSync(file, "utf8"));
  return [...source.matchAll(importedFile)].flatMap(
    ([, specifier]) => fileNamedBy(file, specifier) ?? [],
  );
}

export const kernelModules: readonly string[] = [
  ...new Set(
    globSync(modelsAndReplays, { cwd: repositoryRoot })
      .flatMap((file) => filesImportedBy(join(repositoryRoot, file)))
      .map((file) => posix(relative(repositoryRoot, file)))
      .filter((file) => matchesGlob(file, "packages/*/src/**")),
  ),
].sort();
