import { transformAsync } from "@babel/core";
import syntaxJsx from "@babel/plugin-syntax-jsx";
import presetTypescript from "@babel/preset-typescript";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { libraryLayout } from "../../scripts/dist-specifiers.ts";
import { buildWithASourceDigest } from "../../scripts/source-digest.ts";
import { buildTypeScriptSources } from "../../scripts/typescript-sources.ts";

const buildScript = fileURLToPath(import.meta.url);
const layout = libraryLayout(dirname(buildScript), { ".ts": ".js", ".tsx": ".jsx" });

await buildWithASourceDigest({ layout, buildScript }, () =>
  buildTypeScriptSources(layout, transformAsync, presetTypescript, syntaxJsx),
);
