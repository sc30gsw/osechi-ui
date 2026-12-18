import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, test } from "vite-plus/test";
import { coreBarrel, readCoreSources } from "#/scripts/core-barrel.ts";

const directories: string[] = [];

function barrelOf(files: Readonly<Record<string, string>>): string {
  const directory = mkdtempSync(join(tmpdir(), "core-barrel-"));
  directories.push(directory);
  for (const [file, text] of Object.entries(files)) writeFileSync(join(directory, file), text);
  return coreBarrel(readCoreSources(directory));
}

afterAll(() => {
  for (const directory of directories) rmSync(directory, { recursive: true, force: true });
});

const rule = { tags: ["rule:component-one-shape-function"] };

test(
  "a component exports itself and its props type, another module what its doc comments tag @public",
  rule,
  () => {
    expect(
      barrelOf({
        "Badge.tsx": "export function Badge() {}\nexport type BadgeProps = {};\n",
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

test("a one-line doc comment and one with a line comment after it both carry @public", rule, () => {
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
});

test(
  "a name that several tagged declarations give is exported once, as a value when one is",
  rule,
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
