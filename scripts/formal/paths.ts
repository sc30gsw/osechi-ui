import { join } from "node:path";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const formalScratchRoot = join(repositoryRoot, "node_modules", ".cache", "osechi-formal");
