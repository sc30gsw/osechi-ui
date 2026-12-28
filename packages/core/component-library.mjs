import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSources } from "../../scripts/dist-specifiers.ts";
import { buildWithASourceDigest } from "../../scripts/source-digest.ts";
import { buildDeclarations } from "#/build-declarations.mjs";
import {
  compileLibrarySource,
  componentLibraryLayout,
  constantRulesOf,
  definedVariables,
  extensionNameOf,
  extensionStylesheet,
  extensionStylex,
  tailwindEntry,
} from "#/build-pipeline.mjs";
import { writeComponentStylesheets } from "#/component-stylesheets.mjs";
import { shortClassNames, withShortNames, writeShortNames } from "#/short-class-names.mjs";

const stylesheet = "styles.css";
const coreRoot = dirname(fileURLToPath(import.meta.url));

export async function buildComponentLibrary(
  buildScriptUrl,
  { stylex, partTypeFrom, stylesheetOf, splitByComponent = false },
) {
  const buildScript = fileURLToPath(buildScriptUrl);
  const packageRoot = dirname(buildScript);
  const layout = componentLibraryLayout(packageRoot);
  await buildWithASourceDigest({ layout, buildScript }, async () => {
    const rules = [];
    await buildSources(layout, async (filename, source) => {
      const compiled = await compileLibrarySource({ filename, source, packageRoot, stylex });
      rules.push(...compiled.rules);
      return compiled.code;
    });
    await writeFile(join(layout.outputDirectory, "tailwind.css"), tailwindEntry(stylesheet));
    const css = await stylesheetOf(rules, layout.outputDirectory);
    const names = shortClassNames(stylex.classNamePrefix, rules, css);
    const shortened = withShortNames(css, names);
    await writeFile(join(layout.outputDirectory, stylesheet), shortened);
    await writeShortNames(layout.outputDirectory, names);
    if (splitByComponent) {
      await writeComponentStylesheets(layout.outputDirectory, shortened, new Set(names.values()));
    }
    buildDeclarations(packageRoot, partTypeFrom);
  });
}

export async function buildExtension(buildScriptUrl) {
  const packageRoot = dirname(fileURLToPath(buildScriptUrl));
  const stylex = extensionStylex(packageRoot);
  await buildComponentLibrary(buildScriptUrl, {
    stylex,
    partTypeFrom: "@osechi/core/authoring",
    stylesheetOf: async (rules, outputDirectory) =>
      extensionStylesheet(
        extensionNameOf(packageRoot),
        [...rules, ...(await constantRulesOf(coreRoot, stylex))],
        await definedVariables(outputDirectory),
      ),
  });
}
