import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, test } from "vite-plus/test";
import {
  barrelFile,
  coreBarrel,
  coreReadme,
  functionsBarrel,
  generatedFiles,
  readCoreSources,
  type CoreSources,
} from "#/scripts/core-barrel.ts";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";

const directories: string[] = [];

function directoryOf(files: Readonly<Record<string, string>>): string {
  const directory = mkdtempSync(join(tmpdir(), "core-barrel-"));
  directories.push(directory);
  for (const [file, text] of Object.entries(files)) writeFileSync(join(directory, file), text);
  return directory;
}

function sourcesOf(files: Readonly<Record<string, string>>): CoreSources {
  return readCoreSources(directoryOf(files));
}

function barrelOf(files: Readonly<Record<string, string>>): string {
  return coreBarrel(sourcesOf(files));
}

afterAll(() => {
  for (const directory of directories) rmSync(directory, { recursive: true, force: true });
});

test(
  "a component exports itself and its props type, a kebab-case module what its doc comments tag @public, and a StyleX or variables module nothing",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    expect(
      barrelOf({
        "Badge.tsx": "export function Badge() {}\nexport type BadgeProps = {};\n",
        "Badge.variables.ts": "/** @public */\nexport const badgeVariables = {};\n",
        "badge.stylex.ts": "/** @public */\nexport const badgeStyles = {};\n",
        "badge-size.ts": [
          "/**",
          " * The sizes of a badge.",
          " * @public",
          " */",
          "export type BadgeSize = string;",
          "/** Not for consumers. */",
          "export const badgeSizes = [];",
          "export function sizeOf() {}",
        ].join("\n"),
      }),
    ).toBe(
      [
        'export { Badge, type BadgeProps } from "#/src/Badge.tsx";',
        'export { type BadgeSize } from "#/src/badge-size.ts";',
        "",
      ].join("\n"),
    );
  },
);

test(
  "a library built on the core exports each name of a module that is not internal, tagged or not",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const directory = directoryOf({
      "internal-size.ts": "export const step = 1;\n",
      "size-of.ts": "const step = 1;\nexport function sizeOf() {\n  return step;\n}\n",
      "types.ts": "export type Size = string;\n",
    });

    expect(coreBarrel(readCoreSources(directory, "its public modules"))).toBe(
      [
        'export { sizeOf } from "#/src/size-of.ts";',
        'export { type Size } from "#/src/types.ts";',
        "",
      ].join("\n"),
    );
  },
);

test(
  "the functions entry of a library built on the core holds each public module that reaches no package and no JSX module, not even through another",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const directory = directoryOf({
      "Tile.tsx": "export function Tile() {}\n",
      "create-size.ts": 'import "solid-js";\nexport function createSize() {}\n',
      "functions.ts": "export const old = 1;\n",
      "internal-solid.ts":
        'import type { Accessor } from "solid-js";\nexport type A = Accessor<1>;\n',
      "internal-step.ts": 'import "#/src/types.ts";\nexport const step = 1;\n',
      "size-of.ts": 'import { step } from "#/src/internal-step.ts";\nexport const sizeOf = step;\n',
      "size-signal.ts": 'import type { A } from "#/src/internal-solid.ts";\nexport type B = A;\n',
      "tile-of.ts": 'export type TileOf = typeof import("#/src/Tile.tsx");\n',
      "types.ts": 'import "#/src/size-of.ts";\nexport type Size = string;\n',
    });

    expect(functionsBarrel(readCoreSources(directory, "its public modules"))).toBe(
      [
        'export { sizeOf } from "#/src/size-of.ts";',
        'export { type Size } from "#/src/types.ts";',
        "",
      ].join("\n"),
    );
  },
);

test(
  "a one-line doc comment and one with a line comment after it both carry @public",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    expect(
      barrelOf({
        "mix.ts":
          "/** Mixes two colours. @public */\nexport function mix(one: string): string {\n  return one;\n}\n",
        "shade.ts": [
          "/**",
          " * A shade.",
          " * @public",
          " */",
          "// oxlint-disable-next-line no-magic-numbers",
          "export const shade = 1;",
        ].join("\n"),
      }),
    ).toBe(
      ['export { mix } from "#/src/mix.ts";', 'export { shade } from "#/src/shade.ts";', ""].join(
        "\n",
      ),
    );
  },
);

test(
  "a name that several tagged declarations give is exported once, as a value when one is",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    expect(
      barrelOf({
        "colors.ts": [
          "/** @public */",
          "export function tuple(one: string): string[];",
          "/** @public */",
          "export function tuple(one: string, other: string): string[];",
          "export function tuple(...all: string[]): string[] {",
          "  return all;",
          "}",
        ].join("\n"),
        "size.ts": [
          "/** @public */",
          "export const Size = 1;",
          "/** @public */",
          "export type Size = number;",
        ].join("\n"),
      }),
    ).toBe(
      [
        'export { tuple } from "#/src/colors.ts";',
        'export { Size } from "#/src/size.ts";',
        "",
      ].join("\n"),
    );
  },
);

test(
  "a barrel line over the formatter's width is what the formatter prints, one name or several",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const oneName = "theOnePublicHelperOfAModuleWhoseNameIsLongEnoughToPassTheWidthAlone";
    const barrel = barrelOf({
      "long-helper-module.ts": `/** @public */\nexport const ${oneName} = 1;\n`,
      "long-pair-module.ts": [
        "/** @public */",
        "export const firstPublicHelperWithALongName = 1;",
        "/** @public */",
        "export const secondPublicHelperWithALongName = 2;",
      ].join("\n"),
    });
    const formatted = execFileSync(installedVp, ["fmt", `--stdin-filepath=${barrelFile}`], {
      cwd: repositoryRoot,
      encoding: "utf8",
      input: barrel,
    });

    expect(barrel).toBe(formatted);
    expect(barrel.split("\n").filter((line) => line.length > 100)).toHaveLength(1);
  },
);

test(
  "the README lists, in code-unit order, each component no other carries, with the members it carries whose value the barrel exports",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const sources = sourcesOf({
      "Zeta.tsx": "export function Zeta() {}\n",
      "Card.tsx": [
        "export function Card() {}",
        "function helper() {}",
        "Card.Section = CardSection;",
        "Card.helper = helper;",
        "Card.Stack = CardStack;",
        "Card.Size = Size;",
      ].join("\n"),
      "CardSection.tsx": "export function CardSection() {}\n",
      "card-stack.tsx": "/** @public */\nexport function CardStack() {}\n",
      "CB.tsx": "export function CB() {}\n",
      "size.ts": "/** @public */\nexport type Size = number;\nexport const Size = 1;\n",
    });
    const readme = coreReadme("# Title\n\n## Components\n\nOld list.\n\n## Next\n", sources);

    expect(readme.split("\n").filter((line) => !line.startsWith("The package"))).toEqual([
      "# Title",
      "",
      "## Components",
      "",
      "",
      "- `CB`, with `CBProps`",
      "- `Card`, with `CardProps`, carries `Card.Section`, `Card.Stack`",
      "- `Zeta`, with `ZetaProps`",
      "",
      "## Next",
      "",
    ]);
  },
);

test(
  "a tagged statement that is not one exported declaration with a plain name is an error naming its file",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const sources = [
      "/** @public */\nexport const { alpha, beta } = { alpha: 1, beta: 2 };\n",
      "const alpha = 1;\n/** @public */\nexport { alpha };\n",
      '/** @public */\nexport { alpha } from "#/src/alpha.ts";\n',
      "/** @public */\nexport default function alpha() {}\n",
      "/** @public */\nconst alpha = 1;\n",
    ];
    for (const source of sources) {
      expect(() => barrelOf({ "tagged.ts": source }), source).toThrow(
        /tagged\.ts: a public statement is not .* Write one plain declaration/,
      );
    }
  },
);

test(
  "git keeps the lines that both sides of a merge add to each module that is generated whole, and to no other file, because only the command that writes those puts them in order",
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const rules = readFileSync(join(repositoryRoot, ".gitattributes"), "utf8").split("\n");
    const generated = generatedFiles().map(({ file }) => file);

    expect(rules.filter((rule) => rule.includes("merge=")).toSorted()).toEqual(
      generated
        .filter((file) => file.endsWith(".ts"))
        .map((file) => `${file} merge=union`)
        .toSorted(),
    );
  },
);
