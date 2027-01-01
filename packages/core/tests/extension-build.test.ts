import { mkdirSync, readFileSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import {
  compileLibrarySource,
  constantRulesOf,
  extensionStylesheet,
  extensionStylex,
  LIBRARY_CASCADE_LAYER,
  extensionNameOf,
} from "#/build-pipeline.ts";
import {
  componentLayer,
  extensionLayer,
  extensionVariableLayer,
  libraryLayers,
} from "#/src/layers.ts";
import { buildExtension } from "#/component-library.ts";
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

test("an extension whose components add no style of their own builds a stylesheet with no empty layer list", async () => {
  const css = await builtFrom("", "");
  expect(css).toContain(".sx-tile-size");
  expect(css).not.toMatch(/@layer\s*;/);
});

test("an extension reads the core's tokens by their public names, and its constants by their values", async () => {
  const css = await builtFrom(
    'import { tokens } from "@osechi/core/authoring/tokens.stylex";\nimport { statuses } from "@osechi/core/authoring/statuses.stylex";',
    'color: tokens["--osechi-color-text"], opacity: statuses.disabledOpacity',
  );

  expect(css).toContain("{color:var(--osechi-color-text)}");
  expect(css).toContain("{opacity:var(--osechi-disabled-opacity)}");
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
    const fromTheComponents = libraryLayers.slice(libraryLayers.indexOf(componentLayer));
    expect(fromTheComponents.slice(0, 3)).toEqual([componentLayer, extensionLayer, "style-props"]);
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

test("no variable of a component library carries the name of a variable of another library", () => {
  const owners = Map.groupBy(
    libraryOutputs.flatMap(({ folder, variableRows }) =>
      variableRows.map(({ name }) => ({ owner: folder, name })),
    ),
    ({ name }) => name,
  );
  const shared = [...owners].flatMap(([name, uses]) => {
    const names = [...new Set(uses.map(({ owner }) => owner))];
    return names.length > 1 ? [`${name}: ${names.join(" and ")} both write it. Rename one.`] : [];
  });

  expect(libraryOutputs.length).toBeGreaterThan(1);
  expect(shared).toEqual([]);
});

const tile = `import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createParts, type ElementProps, extend } from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { tileVariables } from "#/src/Tile.variables.ts";

const styles = stylex.create({ root: { color: tokens["--osechi-color-text"] } });

export type TileProps = ElementProps<"div", typeof styles, object>;

export function Tile(props: TileProps): JSX.Element {
  const { root } = createParts(tileVariables, styles, props, {
    variables: { "tile-size": () => undefined },
  });
  return <div {...root} />;
}

Tile.extend = extend<TileProps>;
`;

const tileVariables = `import { defineVariables } from "@osechi/core/authoring";

export const tileVariables = defineVariables("Tile", {
  "tile-size": { kind: "length", responsive: true, property: "min-height" },
});
`;

async function inTheBuiltTile(check: (built: (file: string) => string) => void): Promise<void> {
  await inTemporaryTree(
    {
      "package.json": JSON.stringify({
        name: `@osechi/${extension}`,
        type: "module",
        imports: { "#/*": "./*" },
      }),
      "tsconfig.json": JSON.stringify({
        extends: join(coreRoot, "tsconfig.json"),
        include: ["src"],
      }),
      "build.ts": "",
      "src/index.ts": 'export { Tile, type TileProps } from "#/src/Tile.tsx";\n',
      "src/Tile.tsx": tile,
      "src/Tile.variables.ts": tileVariables,
    },
    async (packageRoot) => {
      const modules = join(packageRoot, "node_modules");
      mkdirSync(join(modules, "@osechi"), { recursive: true });
      symlinkSync(coreRoot, join(modules, "@osechi/core"));
      for (const name of ["@solidjs", "@stylexjs", "solid-js"]) {
        symlinkSync(join(coreRoot, "node_modules", name), join(modules, name));
      }

      await buildExtension(pathToFileURL(join(packageRoot, "build.ts")).href);

      check((file) => readFileSync(join(packageRoot, "dist", file), "utf8"));
    },
  );
}

test("a package built with buildExtension ships JSX, declarations and a stylesheet that name only the core's public entries", async () => {
  await inTheBuiltTile((built) => {
    expect(built("styles.css")).toContain("{color:var(--osechi-color-text)}");
    expect(built("Tile.jsx")).toContain(`"sx${extension}-`);
    expect(built("Tile.jsx")).toContain('from "@osechi/core/authoring"');
    expect(built("Tile.d.ts")).toContain('from "@osechi/core/authoring"');
    expect(built("index.d.ts")).toContain("TileProps");
    expect(built("Tile.jsx") + built("Tile.d.ts")).not.toContain("@stylexjs/stylex");
  });
});

test("a package that defines a component's variables in a module of their own ships their declaration and their rules", async () => {
  await inTheBuiltTile((built) => {
    expect(built("Tile.variables.d.ts")).toContain('import("@osechi/core/authoring").Variables<');
    expect(built("styles.css")).toContain("{min-height:var(--sx-tile-size)}");
  });
});

test("the theme entry of a package's component keeps the type of its props in the declaration", async () => {
  await inTheBuiltTile((built) => {
    expect(built("Tile.d.ts")).toContain("ThemeComponent<TileProps>");
    expect(built("Tile.d.ts")).not.toMatch(/\bany\b/);
  });
});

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
  ({ directory, stylesheet, variableRows }) => {
    const root = postcss.parse(stylesheet);
    const outside: string[] = [];
    const inVariables: string[] = [];
    root.walkRules((rule) => {
      const layers = layersAround(rule).toReversed();
      if (layers[1] !== extensionLayer || layers[2] !== extensionNameOf(directory))
        outside.push(rule.selector);
      if (layers[3] === extensionVariableLayer) inVariables.push(rule.toString());
    });

    expect(outside).toEqual([]);
    for (const { name, row } of variableRows) {
      const own = variableClass(name, "base");
      expect(inVariables).toContain(`.${own}{${row.property ?? `--${name}`}:var(--${own})}`);
      expect(stylesheet).toContain(`@property --${own}{syntax:"*";inherits:false}`);
    }
  },
);
