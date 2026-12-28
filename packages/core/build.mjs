import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  behaviourSdkHiddenRule,
  definedVariables,
  libraryStylesheet,
  libraryStylex,
} from "#/build-pipeline.mjs";
import { buildComponentLibrary } from "#/component-library.mjs";

const packageRoot = dirname(fileURLToPath(import.meta.url));

await buildComponentLibrary(import.meta.url, {
  stylex: libraryStylex(packageRoot),
  splitByComponent: true,
  stylesheetOf: async (rules, outputDirectory) => {
    const built = (file) => import(pathToFileURL(join(outputDirectory, file)).href);
    const { stylePropRules } = await built("style-prop-table.js");
    const { colorLayer, stylePropLayer } = await built("layers.js");
    const { colorRules } = await built("color-rules.js");
    return libraryStylesheet(
      rules,
      {
        [colorLayer]: colorRules(),
        [stylePropLayer]: stylePropRules(await definedVariables(outputDirectory)),
      },
      behaviourSdkHiddenRule(packageRoot),
    );
  },
});
