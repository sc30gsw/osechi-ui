import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { tablesIn } from "#/packages/core/spec/collected.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";
import { colorContrastRuleOf } from "#/tests/support/contrast-rule.ts";

const folder = "tests/support/contrast-exceptions";
const modules: [path: string, module: Readonly<Record<string, PartContrast>>][] = await Promise.all(
  globSync(`${folder}/*.ts`, { cwd: repositoryRoot })
    .toSorted()
    .map(async (path) => [path, await import(pathToFileURL(join(repositoryRoot, path)).href)]),
);

export const colorContrastRule = colorContrastRuleOf(
  tablesIn<PartContrast>(folder, "Contrast", Object.fromEntries(modules)).map(([, part]) => part),
);
