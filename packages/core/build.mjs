import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSources } from "../../scripts/dist-specifiers.ts";
import { buildWithASourceDigest } from "../../scripts/source-digest.ts";
import { buildDeclarations } from "#/build-declarations.mjs";
import {
  behaviourSdkHiddenRule,
  compileLibrarySource,
  componentLibraryLayout,
  definedVariables,
  libraryStylesheet,
  tailwindEntry,
} from "#/build-pipeline.mjs";

const buildScript = fileURLToPath(import.meta.url);
const packageRoot = dirname(buildScript);
const layout = componentLibraryLayout(packageRoot);

await buildWithASourceDigest({ layout, buildScript }, async () => {
  const rules = [];
  await buildSources(layout, async (filename, source) => {
    const compiled = await compileLibrarySource({ filename, source, packageRoot });
    rules.push(...compiled.rules);
    return compiled.code;
  });

  const { stylePropRules } = await import(
    pathToFileURL(join(layout.outputDirectory, "style-prop-table.js")).href
  );
  const { colorLayer, stylePropLayer } = await import(
    pathToFileURL(join(layout.outputDirectory, "layers.js")).href
  );
  const { colorRules } = await import(
    pathToFileURL(join(layout.outputDirectory, "color-rules.js")).href
  );
  const stylesheet = "styles.css";
  await writeFile(join(layout.outputDirectory, "tailwind.css"), tailwindEntry(stylesheet));
  await writeFile(
    join(layout.outputDirectory, stylesheet),
    libraryStylesheet(
      rules,
      {
        [colorLayer]: colorRules(),
        [stylePropLayer]: stylePropRules(await definedVariables(layout.outputDirectory)),
      },
      behaviourSdkHiddenRule(packageRoot),
    ),
  );
  buildDeclarations(packageRoot);
  console.log(
    `dist/${stylesheet}: ${rules.length} rules, the style-prop rules and the SDK's hidden rule`,
  );
});
