import { join } from "node:path";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const tlaTsCli = join(repositoryRoot, "node_modules", "tla-ts", "dist", "cli.js");
export const formalScratchRoot = join(repositoryRoot, "node_modules", ".cache", "osechi-formal");
