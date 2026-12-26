import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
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
  "the file that declares the part type imports nothing for it. It does not read the declarations of the form, primitives and modals packages",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const written = withoutStylexTypes(stylesDeclaration, { partTypeFrom: undefined });

    expect(written).not.toContain("import type { CompiledPart }");
    expect(written).toContain('Record<"root" | "inner-part", CompiledPart>');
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

test(
  "a source with a type error still gets its declaration file",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const packageRoot = mkdtempSync(join(tmpdir(), "declarations-"));
    try {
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
      writeFileSync(join(packageRoot, "src/wrong.ts"), 'export const wrong: number = "text";\n');

      buildDeclarations(packageRoot);

      expect(existsSync(join(packageRoot, "dist/wrong.d.ts"))).toBe(true);
    } finally {
      rmSync(packageRoot, { recursive: true, force: true });
    }
  },
);
