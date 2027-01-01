import { globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { scaleToken } from "#/src/scale.ts";
import { descendants, parse, ts, virtualFile } from "../../../scripts/syntax.ts";

const packages = join(import.meta.dirname, "../..");
const stylesheets = ["core", "animated", "carousel", "dates", "dropzone"];
const pixels = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)px\b/g;
const roundEnds = 999;
const ofAHiddenElement = ["width:1px", "height:1px", "margin:-1px"];
const deviceSteps = ["--carousel-size-step"];

function unscaledIn(css: string): string[] {
  const found: string[] = [];
  postcss.parse(css).walkDecls((declaration) => {
    const written = `${declaration.prop}:${declaration.value}`;
    if (ofAHiddenElement.includes(written) || deviceSteps.includes(declaration.prop)) return;
    const lengths = (declaration.value.match(pixels) ?? []).map(Number.parseFloat);
    if (lengths.some((length) => length !== 0 && length < roundEnds)) {
      found.push(written);
    }
  });
  return found;
}

test("a length in px is found, but for none, a round end and the box of a hidden element", () => {
  expect(
    unscaledIn(
      "a{border-width:1px;margin:0px;border-radius:9999px}b{width:1px;height:1px;margin:-1px}i{inset:calc(100% - .5px)}",
    ),
  ).toEqual(["border-width:1px", "inset:calc(100% - .5px)"]);
});

test.each(stylesheets)(
  "each length of the %s stylesheet is in rem, so that it follows the theme's scale",
  (name) => {
    expect(unscaledIn(readFileSync(join(packages, name, "dist/styles.css"), "utf8"))).toEqual([]);
  },
);

const rem = /(?<![\w.#-])-?(?=[\d.]*[1-9])(?:\d+\.?\d*|\.\d+)rem\b/;

function remWrittenIn(file: string): string[] {
  return descendants(parse(file)).flatMap((node) =>
    ts.isStringLiteral(node) && rem.test(node.text) && !node.text.includes(scaleToken)
      ? [`${relative(packages, file)}: ${node.text}`]
      : [],
  );
}

type SyntaxNode = ReturnType<typeof descendants>[number];

function ancestorsOf(node: SyntaxNode): SyntaxNode[] {
  return node.parent ? [node.parent, ...ancestorsOf(node.parent)] : [];
}

function goesThroughTheScale(node: SyntaxNode): boolean {
  return ancestorsOf(node).some(
    (around) =>
      ts.isCallExpression(around) && /^(?:stylex\.\w+|scaled)$/.test(around.expression.getText()),
  );
}

function runTimeRemIn(file: string): string[] {
  const nodes = descendants(parse(file));
  const reachesRunTime = (node: SyntaxNode): boolean => {
    if (goesThroughTheScale(node)) return false;
    const holder = ancestorsOf(node).find(
      (around) =>
        ts.isVariableDeclaration(around) ||
        ts.isArrowFunction(around) ||
        ts.isFunctionDeclaration(around),
    );
    if (!holder || !ts.isVariableDeclaration(holder) || !ts.isIdentifier(holder.name)) return true;
    const constant = holder.name;
    return nodes.some(
      (read) =>
        ts.isIdentifier(read) &&
        read.text === constant.text &&
        read !== constant &&
        !ancestorsOf(read).includes(holder) &&
        reachesRunTime(read),
    );
  };
  return nodes.flatMap((node) =>
    "text" in node &&
    typeof node.text === "string" &&
    !ts.isSourceFile(node) &&
    rem.test(node.text) &&
    reachesRunTime(node)
      ? [`${relative(packages, file)}: ${node.text}`]
      : [],
  );
}

test("a length that code writes at run time is a number of pixels, which the theme's scale reaches, and no rem", () => {
  const files = globSync("*/src/**/*.ts", {
    cwd: packages,
    exclude: ["**/*.stylex.ts", "**/*-look.ts"],
  });
  expect(files).toContain("core/src/combobox-sizes.ts");
  expect(files.flatMap((file) => remWrittenIn(join(packages, file)))).toEqual([]);
});

test("a length in rem that reaches the markup is found, by a constant too, and one that stylex or scaled takes is not", () => {
  const source = `
    const gap = "0.5rem";
    const corners = \`min(2rem, \${gap})\`;
    const styles = stylex.create({ root: { gap, width: "3rem" } });
    const mark = scaled("inset 0.25rem white");
    export const Part = () => <Icon size="1.5rem" style={{ "border-radius": corners, "box-shadow": mark }} {...styles.root} />;
  `;
  expect(runTimeRemIn(virtualFile(source, ".tsx")).map((found) => found.split(": ")[1])).toEqual([
    "0.5rem",
    "min(2rem, ",
    "1.5rem",
  ]);
});

test("a component's length in rem goes through stylex or scaled, and not to its markup as written", () => {
  const files = globSync("*/src/**/*.tsx", { cwd: packages });
  expect(files).toContain("dropzone/src/Dropzone.tsx");
  expect(files.flatMap((file) => runTimeRemIn(join(packages, file)))).toEqual([]);
});
