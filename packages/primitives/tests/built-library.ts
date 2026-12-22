import { existsSync } from "node:fs";
import { join } from "node:path";
import type * as Primitives from "#/src/index.ts";

export const primitivesDist = join(import.meta.dirname, "../dist");

const entry = join(primitivesDist, "index.js");

if (!existsSync(entry)) {
  throw new Error(`${primitivesDist}: build the primitives first; it holds no index.js.`);
}

export const primitivesLibrary = (await import(entry)) as typeof Primitives;
