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

const packageRoot = dirname(fileURLToPath(import.meta.url));

await buildComponentLibrary(import.meta.url, {
  stylex: libraryStylex(packageRoot),
  splitStylesheet: writeComponentStylesheets,
  stylesheetOf: async (rules, outputDirectory) => {
    const built = <Module>(file: string): Promise<Module> =>
      import(pathToFileURL(join(outputDirectory, file)).href) as Promise<Module>;
    const { stylePropRules } = await built<typeof stylePropTable>("style-prop-table.js");
    const { colorLayer, stylePropLayer } = await built<typeof layers>("layers.js");
    const { colorRules } = await built<typeof colorRulesModule>("color-rules.js");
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
