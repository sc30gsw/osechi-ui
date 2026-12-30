import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vite-plus/test";
import { libraryLayout } from "../../../scripts/dist-specifiers.ts";
import {
  buildDeclarations,
  withLocalSpecifiers,
  withoutStylexTypes,
} from "#/build-declarations.mjs";

const stylesDeclaration = [
  'import * as stylex from "@stylexjs/stylex";',
  "declare const styles: Readonly<{",
  "    readonly root: Readonly<{",
  '        readonly "--button-bg": stylex.StyleXClassNameFor<"--button-bg", unknown>;',
  '        readonly color: stylex.StyleXClassNameFor<"color", string>;',
  "    }>;",
  '    readonly "inner-part": Readonly<{',
  '        readonly display: stylex.StyleXClassNameFor<"display", "flex">;',
  "    }>;",
  "}>;",
  "export type ButtonProps = {",
  "    size?: string;",
  "};",
].join("\n");

test(
  "a part's StyleX types become the library's own type, keyed by the part names",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const written = withoutStylexTypes(stylesDeclaration, { partTypeFrom: "./parts.js" });

    expect(written).toContain(
      'declare const styles: Readonly<Record<"root" | "inner-part", CompiledPart>>;',
    );
    expect(written).toContain('import type { CompiledPart } from "./parts.js";');
    expect(written).toContain("export type ButtonProps = {");
    expect(written).not.toContain("stylex");
  },
);

test(
  "exported styles, as a look that two components share, stay exported",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const written = withoutStylexTypes(
      stylesDeclaration.replace("declare const styles", "export declare const buttonLook"),
      { partTypeFrom: "./parts.js" },
    );

    expect(written).toContain(
      'export declare const buttonLook: Readonly<Record<"root" | "inner-part", CompiledPart>>;',
    );
    expect(written).not.toContain("stylex");
  },
);

test(
  "the file that declares the part type imports nothing for it",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const written = withoutStylexTypes(stylesDeclaration, { partTypeFrom: undefined });

    expect(written).not.toContain("import type { CompiledPart }");
    expect(written).toContain('Record<"root" | "inner-part", CompiledPart>');
  },
);

test.for([
  'import type { CompiledPart } from "./part-sources.js";',
  'import { type CompiledPart, createParts } from "./part-sources.js";',
])(
  "a file that imports the part type itself gets no second import of it: %s",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  (own) => {
    const written = withoutStylexTypes(`${own}\n${stylesDeclaration}`, {
      partTypeFrom: "./parts.js",
    });

    expect(written.match(/^import .*$/gm)).toEqual([own]);
  },
);

test(
  "a variable group becomes the plain object it is at run time",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const written = withoutStylexTypes(
      [
        'import * as stylex from "@stylexjs/stylex";',
        "export declare const tokens: stylex.VarGroup<Readonly<{",
        '    "--osechi-color-text": string;',
        "}>, symbol>;",
      ].join("\n"),
      { partTypeFrom: "./parts.js" },
    );

    expect(written).toBe(
      ["export declare const tokens: Readonly<{", '    "--osechi-color-text": string;', "}>;"].join(
        "\n",
      ),
    );
  },
);

test(
  "a declaration that holds no StyleX type is left as written",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const text = "declare const styles: Readonly<{\n    readonly root: string;\n}>;\nexport {};";

    expect(withoutStylexTypes(text, { partTypeFrom: "./parts.js" })).toBe(text);
  },
);

test(
  "a subpath import in a declaration becomes the relative path of the file's output",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const packageRoot = join(import.meta.dirname, "..");
    const layout = libraryLayout(packageRoot, { ".ts": ".js", ".tsx": ".js" });
    const written = withLocalSpecifiers(
      'import { a } from "#/src/Button.tsx";\ntype T = import("#/src/colors.ts").X;\nimport type { J } from "@solidjs/web";',
      { importer: join(packageRoot, "src/Group.ts"), layout },
    );

    expect(written).toBe(
      'import { a } from "./Button.js";\ntype T = import("./colors.js").X;\nimport type { J } from "@solidjs/web";',
    );
  },
);

test(
  "a relative import tsc wrote with no extension gets the .js that a nodenext compiler needs",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const packageRoot = join(import.meta.dirname, "..");
    const layout = libraryLayout(packageRoot, { ".ts": ".js", ".tsx": ".js" });
    const written = withLocalSpecifiers(
      'type T = import("./create-theme").Theme;\nimport type { P } from "../parts/part";\nimport type { V } from "./Button.variables";\nimport type { Q } from "./done.js";',
      { importer: join(packageRoot, "src/Group.ts"), layout },
    );

    expect(written).toBe(
      'type T = import("./create-theme.js").Theme;\nimport type { P } from "../parts/part.js";\nimport type { V } from "./Button.variables.js";\nimport type { Q } from "./done.js";',
    );
  },
);

function packageWith(sources: Readonly<Record<string, string>>): string {
  const packageRoot = mkdtempSync(join(tmpdir(), "declarations-"));
  onTestFinished(() => rmSync(packageRoot, { recursive: true, force: true }));
  mkdirSync(join(packageRoot, "src"));
  writeFileSync(
    join(packageRoot, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        target: "ESNext",
        module: "esnext",
        moduleResolution: "bundler",
        skipLibCheck: true,
      },
      include: ["src"],
    }),
  );
  for (const [name, text] of Object.entries(sources)) {
    writeFileSync(join(packageRoot, "src", name), text);
  }
  return packageRoot;
}

function declarationsBuiltIn(packageRoot: string): Record<string, string> {
  const dist = join(packageRoot, "dist");
  rmSync(dist, { recursive: true, force: true });
  buildDeclarations(packageRoot);
  return Object.fromEntries(
    readdirSync(dist)
      .sort()
      .map((name) => [name, readFileSync(join(dist, name), "utf8")]),
  );
}

test(
  "a source with a type error still gets its declaration file",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const packageRoot = packageWith({ "wrong.ts": 'export const wrong: number = "text";\n' });

    expect(declarationsBuiltIn(packageRoot)).toHaveProperty(["wrong.d.ts"]);
  },
);

test(
  "a build after an edit writes the declarations that a first build of the same sources writes",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const uses = 'import { size } from "./size.js";\nexport const twice = [size, size];\n';
    const before = { "size.ts": "export const size = 1 as number;\n", "uses.ts": uses };
    const after = { "size.ts": 'export const size = "1" as string;\n', "uses.ts": uses };
    const edited = packageWith({ ...before, "removed.ts": "export const removed = 1;\n" });
    expect(Object.keys(declarationsBuiltIn(edited))).toEqual([
      "removed.d.ts",
      "size.d.ts",
      "uses.d.ts",
    ]);

    rmSync(join(edited, "src/removed.ts"));
    writeFileSync(join(edited, "src/size.ts"), after["size.ts"]);

    const rebuilt = declarationsBuiltIn(edited);
    expect(rebuilt["uses.d.ts"]).toContain("string[]");
    expect(rebuilt).toEqual(declarationsBuiltIn(packageWith(after)));
  },
);

test(
  "a declaration file written by hand in the sources does not stop the build, and is not published",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const packageRoot = packageWith({
      "assets.d.ts": 'declare module "*.txt" {\n  const text: string;\n  export default text;\n}\n',
      "size.ts": "export const size = 1;\n",
    });

    expect(Object.keys(declarationsBuiltIn(packageRoot))).toEqual(["size.d.ts"]);
  },
);
