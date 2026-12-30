import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  behaviourSdkHiddenRule,
  definedVariables,
  libraryStylesheet,
  libraryStylex,
} from "#/build-pipeline.mjs";
import { buildComponentLibrary } from "#/component-library.mjs";
import { writeComponentStylesheets } from "#/component-stylesheets.mjs";
import { typographyClass } from "#/src/typography-class.ts";
import { typographyRules } from "#/src/typography-rules.ts";

const packageRoot = dirname(fileURLToPath(import.meta.url));

await buildComponentLibrary(import.meta.url, {
  stylex: libraryStylex(packageRoot),
  splitStylesheet: (directory, css, compiled) =>
    writeComponentStylesheets(directory, css, new Set([...compiled, typographyClass])),
  stylesheetOf: async (rules, outputDirectory) => {
    const built = (file) => import(pathToFileURL(join(outputDirectory, file)).href);
    const { stylePropRules } = await built("style-prop-table.js");
    const { colorLayer, stylePropLayer, typographyLayer } = await built("layers.js");
    const { colorRules } = await built("color-rules.js");
    return libraryStylesheet(
      rules,
      {
        [colorLayer]: colorRules(),
        [typographyLayer]: typographyRules(),
        [stylePropLayer]: stylePropRules(await definedVariables(outputDirectory)),
      },
      behaviourSdkHiddenRule(packageRoot),
    );
  },
});
