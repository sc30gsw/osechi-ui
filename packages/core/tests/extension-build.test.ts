import { mkdirSync, symlinkSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import {
  compileLibrarySource,
  constantRulesOf,
  extensionStylesheet,
  extensionStylex,
  LIBRARY_CASCADE_LAYER,
} from "#/build-pipeline.mjs";
import {
  componentLayer,
  extensionLayer,
  extensionVariableLayer,
  libraryLayers,
} from "#/src/layers.ts";
import { variableClass } from "#/src/style-prop-table.ts";
import { defineVariables } from "#/src/variables.ts";
import { libraryOutputs } from "#/tests/built-library.ts";
import { layersAround, nestedLayerOrder } from "#/tests/cascade-layers.ts";
import { inTemporaryTree } from "../../../tests/support/temporary-tree.ts";

const coreRoot = dirname(import.meta.dirname);
const extension = "extra";
const variables = [defineVariables("Tile", { "tile-size": { kind: "length", responsive: false } })];

async function builtFrom(imports: string, styles: string): Promise<string> {
  return inTemporaryTree(
    { "package.json": JSON.stringify({ name: `@osechi/${extension}`, type: "module" }) },
    async (packageRoot) => {
      mkdirSync(join(packageRoot, "node_modules/@osechi"), { recursive: true });
      symlinkSync(coreRoot, join(packageRoot, "node_modules/@osechi/core"));
      const stylex = extensionStylex(packageRoot);
      const { rules } = await compileLibrarySource({
        filename: join(packageRoot, "src/Tile.tsx"),
        source: `import * as stylex from "@stylexjs/stylex";\n${imports}\nexport const styles = stylex.create({ root: { ${styles} } });\n`,
        packageRoot,
        stylex,
      });
      return extensionStylesheet(
        extension,
        [...rules, ...(await constantRulesOf(coreRoot, stylex))],
        variables,
      );
    },
  );
}

test("an extension reads the core's tokens by their public names, and its constants by their values", async () => {
  const css = await builtFrom(
    'import { tokens } from "@osechi/core/authoring/tokens.stylex";\nimport { statuses } from "@osechi/core/authoring/statuses.stylex";',
    'color: tokens["--osechi-color-text"], opacity: statuses.disabledOpacity',
  );

  expect(css).toContain("{color:var(--osechi-color-text)}");
  expect(css).toContain("{opacity:0.5}");
  expect(css).not.toMatch(/var\(--sx(?!-tile-size)/);
});

test(
  "an extension's rules sit in a layer of its own between the core's components and the style props, its classes carry its own prefix, and the variables its props set outrank its styles",
  { tags: ["rule:stylesheet-starts-one-order"] },
  async () => {
    const css = await builtFrom("", '"--tile-size": "1rem", color: "red"');
    const [library] = postcss
      .parse(css)
      .nodes.filter(
        (node): node is postcss.AtRule =>
          node.type === "atrule" && node.params === LIBRARY_CASCADE_LAYER,
      );
    const placed: [selector: string, ...layers: string[]][] = [];
    library.walkRules((rule) => {
      placed.push([rule.selector, ...layersAround(rule).toReversed()]);
    });

    expect(nestedLayerOrder(library)).toEqual([...libraryLayers]);
    expect(libraryLayers.slice(1, 4)).toEqual([componentLayer, extensionLayer, "style-props"]);
    expect(css).toContain(`@layer ${componentLayer}, ${extensionVariableLayer};`);
    expect(
      placed.filter(([, ...layers]) => layers[1] !== extensionLayer || layers[2] !== extension),
    ).toEqual([]);
    expect(
      placed
        .filter(([, ...layers]) => layers[3] === componentLayer)
        .filter(([selector]) => !selector.startsWith(`.sx${extension}-`)),
    ).toEqual([]);
    expect(
      placed.filter(([, ...layers]) => layers[3] === extensionVariableLayer).map(([rule]) => rule),
    ).toEqual([".sx-tile-size"]);
  },
);

test("the build refuses a StyleX value the core does not export for authoring", async () => {
  await expect(
    builtFrom(
      'import { tabsColors } from "@osechi/core/authoring/tabs-colors.stylex";',
      "color: tabsColors.x",
    ),
  ).rejects.toThrow('gives this subpath no "osechi-source" file');
});

test("the build refuses a colour per scheme an extension declares", async () => {
  await expect(builtFrom("", 'color: "light-dark(white, black)"')).rejects.toThrow(
    "is not the value of a custom property",
  );
});

const extensionOutputs = libraryOutputs.filter(({ kind }) => kind === "extension");

test.each(extensionOutputs)(
  "the built stylesheet of $folder sits whole in its own layer, and gives each of its variables one class that sets the variable from a registered custom property",
  { tags: ["rule:stylesheet-starts-one-order"] },
  ({ folder, stylesheet, variableRows }) => {
    const root = postcss.parse(stylesheet);
    const outside: string[] = [];
    const inVariables: string[] = [];
    root.walkRules((rule) => {
      const layers = layersAround(rule).toReversed();
      if (layers[1] !== extensionLayer || layers[2] !== basename(folder))
        outside.push(rule.selector);
      if (layers[3] === extensionVariableLayer) inVariables.push(rule.toString());
    });

    expect(outside).toEqual([]);
    expect(variableRows.length).toBeGreaterThan(0);
    for (const { name, row } of variableRows) {
      const own = variableClass(name, "base");
      expect(inVariables).toContain(`.${own}{${row.property ?? `--${name}`}:var(--${own})}`);
      expect(stylesheet).toContain(`@property --${own}{syntax:"*";inherits:false}`);
    }
  },
);
