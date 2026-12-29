import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";
import { compileErrorsWith, virtualFile } from "#/scripts/syntax.ts";

const compileTimeout = 90_000;
const tooComplex = [2590, 2859];
const libraryExports = join(repositoryRoot, "scripts/library-exports.ts");
const exported = "export type LibraryExports =";
const more = Array.from({ length: 300 }, (_, index) => `More${index}`);

test(
  "the spec's types still compile when the library exports 300 more components",
  { timeout: compileTimeout },
  () => {
    const source = readFileSync(libraryExports, "utf8");
    expect(source).toContain(exported);
    const grown = `${source.replace(exported, `${exported} More &`)}
type More = { readonly [Name in ${more.map((name) => `"${name}"`).join(" | ")}]: (props: { readonly size?: string }) => unknown };
`;
    const lastOne = virtualFile(
      `import type { ComponentName } from "#/packages/core/spec/format.ts";
export const last: ComponentName = "${more.at(-1)}";
`,
      ".ts",
    );
    const errors = compileErrorsWith(new Map([[libraryExports, grown]]), [
      lastOne,
      join(repositoryRoot, "packages/core/spec/system-props.ts"),
      join(repositoryRoot, "packages/core/spec/look/Avatar.ts"),
    ]);
    expect(errors.get(lastOne)).toEqual([]);
    expect(
      [...errors].flatMap(([file, found]) =>
        found.filter(({ code }) => tooComplex.includes(code)).map(({ text }) => `${file}: ${text}`),
      ),
      "A type of the spec grows with the square of the number of components. Do not intersect two unions of component names, and give one node to all member paths.",
    ).toEqual([]);
  },
);
