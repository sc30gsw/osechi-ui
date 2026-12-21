import { existsSync } from "node:fs";
import { join } from "node:path";
import type * as Primitives from "#/src/index.ts";

export const dist = join(import.meta.dirname, "../dist");

const entry = join(dist, "index.js");

if (!existsSync(entry)) {
  throw new Error(`${dist}: build the primitives first; it holds no index.js.`);
}

export const library = (await import(entry)) as typeof Primitives;
