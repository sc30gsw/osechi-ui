import type { Rule } from "@stylexjs/babel-plugin";
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSources } from "../../scripts/dist-specifiers.ts";
import { buildWithASourceDigest } from "../../scripts/source-digest.ts";
import { buildDeclarations } from "#/build-declarations.ts";
import {
  compileLibrarySource,
  componentLibraryLayout,
  constantRulesOf,
  definedVariables,
  extensionNameOf,
  extensionStylesheet,
  extensionStylex,
  type LibraryStylex,
  tailwindEntry,
} from "#/build-pipeline.ts";
import { shortClassNames, withShortNames, writeShortNames } from "#/short-class-names.ts";

const stylesheet = "styles.css";
const coreRoot = dirname(fileURLToPath(import.meta.url));

type ComponentLibrary = {
  readonly stylex: LibraryStylex;
  readonly partTypeFrom?: string;
  readonly stylesheetOf: (rules: readonly Rule[], outputDirectory: string) => Promise<string>;
  readonly splitStylesheet?: (
    outputDirectory: string,
    css: string,
    compiled: ReadonlySet<string>,
  ) => Promise<void>;
};

export async function buildComponentLibrary(
  buildScriptUrl: string,
  { stylex, partTypeFrom, stylesheetOf, splitStylesheet = async () => {} }: ComponentLibrary,
): Promise<void> {
  const buildScript = fileURLToPath(buildScriptUrl);
  const packageRoot = dirname(buildScript);
  const layout = componentLibraryLayout(packageRoot);
  await buildWithASourceDigest({ layout, buildScript }, async () => {
    const rules: Rule[] = [];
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
    await splitStylesheet(layout.outputDirectory, shortened, new Set(names.values()));
    buildDeclarations(packageRoot, partTypeFrom);
  });
}

export async function buildExtension(buildScriptUrl: string): Promise<void> {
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
