import { transformAsync } from "@babel/core";
import presetTypescript from "@babel/preset-typescript";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { libraryLayout } from "../../scripts/dist-specifiers.ts";
import { buildTypeScriptSources } from "../../scripts/typescript-sources.ts";

const layout = libraryLayout(dirname(fileURLToPath(import.meta.url)), { ".ts": ".js" });

await buildTypeScriptSources(layout, transformAsync, presetTypescript);
