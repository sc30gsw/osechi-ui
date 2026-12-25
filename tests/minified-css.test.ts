import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { AtRule, type Node, parse, Rule } from "postcss";
import { build } from "vite-plus";
import { expect, test } from "vite-plus/test";

const repositoryRoot = join(import.meta.dirname, "..");

const libraryStylesheets = globSync("packages/*/package.json", { cwd: repositoryRoot }).flatMap(
  (manifest) => {
    const { exports } = JSON.parse(readFileSync(join(repositoryRoot, manifest), "utf8"));
    const path: unknown = exports?.["./styles.css"];
    return typeof path === "string" ? [join(dirname(manifest), path)] : [];
  },
);

const stylesheets = [
  ...libraryStylesheets,
  ...globSync(["apps/*/src/**/*.css", "apps/*/.storybook/*.css"], { cwd: repositoryRoot }),
].toSorted();

type Minifier = { cssTarget?: string };

async function builtByAnApp(css: string, minifier: Minifier): Promise<string> {
  const entry = "virtual:app.css";
  const output = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [
      {
        name: "app-stylesheet",
        resolveId: (id) => (id === entry ? id : undefined),
        load: (id) => (id === entry ? css : undefined),
      },
    ],
    build: { ...minifier, write: false, minify: true, rollupOptions: { input: entry } },
  });
  const files = [output].flat().flatMap((made) => ("output" in made ? made.output : []));
  const text = files
    .filter((file) => file.type === "asset" && file.fileName.endsWith(".css"))
    .map((file) => ("source" in file ? String(file.source) : ""))
    .join("");
  if (text === "") throw new Error("The app's build gave no stylesheet.");
  return text;
}

function placesOf(node: Node): string[] {
  const around = node.parent;
  const outer = around === undefined ? [""] : placesOf(around);
  const own =
    node instanceof AtRule
      ? [`@${node.name} ${node.params}`]
      : node instanceof Rule
        ? node.selectors
        : [""];
  return outer.flatMap((place) => own.map((name) => `${place} ${name}`.trim()));
}

function declarationsIn(css: string): Set<string> {
  const found = new Set<string>();
  parse(css).walkDecls((declaration) => {
    for (const place of placesOf(declaration)) found.add(`${place} { ${String(declaration)} }`);
  });
  return found;
}

async function takenAwayByTheDefaultTarget(css: string): Promise<string[]> {
  const [written, shipped] = await Promise.all([
    builtByAnApp(css, { cssTarget: "esnext" }),
    builtByAnApp(css, {}),
  ]);
  return [...declarationsIn(written).difference(declarationsIn(shipped))];
}

test.each(stylesheets)(
  "an app's default build keeps every selector and declaration of %s",
  { tags: ["rule:minified-css-keeps-rules"] },
  async (path) => {
    const css = readFileSync(join(repositoryRoot, path), "utf8");
    expect(await takenAwayByTheDefaultTarget(css)).toEqual([]);
  },
);

test.each([
  ["a:dir(rtl) { rotate: 90deg } b { top: 0 }", ["a:dir(rtl) { rotate:90deg }"]],
  ["a { color: light-dark(red, tan) } b { top: 0 }", ["a { color:light-dark(red,tan) }"]],
  ["a:has(b) { color: red } c { color: red }", []],
  ["a:has(b) { color: red } a:has(b) { top: 0 }", []],
  ["a { user-select: none }", []],
])(
  "what the default build of an app takes away from %s is reported, and what it only keeps apart or adds to is not",
  { tags: ["rule:minified-css-keeps-rules"] },
  async (css, taken) => {
    expect(await takenAwayByTheDefaultTarget(css)).toEqual(taken);
  },
);
