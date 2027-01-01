import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  behaviourSdkHiddenRule,
  definedVariables,
  libraryStylesheet,
  libraryStylex,
} from "#/build-pipeline.ts";
import { buildComponentLibrary } from "#/component-library.ts";
import { writeComponentStylesheets } from "#/component-stylesheets.ts";
import type * as colorRulesModule from "#/src/color-rules.ts";
import type * as layers from "#/src/layers.ts";
import type * as stylePropTable from "#/src/style-prop-table.ts";
import { typographyClass } from "#/src/typography-class.ts";
import { typographyRules } from "#/src/typography-look.ts";

type BuiltModules = {
  readonly "style-prop-table.js": typeof stylePropTable;
  readonly "layers.js": typeof layers;
  readonly "color-rules.js": typeof colorRulesModule;
};

const packageRoot = dirname(fileURLToPath(import.meta.url));

await buildComponentLibrary(import.meta.url, {
  stylex: libraryStylex(packageRoot),
  splitStylesheet: (directory, css, compiled) =>
    writeComponentStylesheets(directory, css, new Set([...compiled, typographyClass])),
  stylesheetOf: async (rules, outputDirectory) => {
    const built = <File extends keyof BuiltModules>(file: File): Promise<BuiltModules[File]> =>
      import(pathToFileURL(join(outputDirectory, file)).href) as Promise<BuiltModules[File]>;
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
