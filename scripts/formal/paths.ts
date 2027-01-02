import { join, sep } from "node:path";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const formalScratchRoot = join(repositoryRoot, "node_modules", ".cache", "osechi-formal");

export function treeAsWritten(root: string): string {
  return root.split(`${sep}.stryker-tmp${sep}`, 1)[0];
}
