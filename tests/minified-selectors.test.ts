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
    if (path === undefined) return [];
    if (typeof path !== "string") throw new Error(`${manifest}: ./styles.css names no one file.`);
    return [join(dirname(manifest), path)];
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
    build: { ...minifier, write: false, minify: true, rolldownOptions: { input: entry } },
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

function selectorsIn(css: string): Set<string> {
  const found = new Set<string>();
  parse(css).walkRules((rule) => {
    for (const place of placesOf(rule)) found.add(place);
  });
  return found;
}

async function takenAwayByTheDefaultTarget(css: string): Promise<string[]> {
  const [written, shipped] = await Promise.all([
    builtByAnApp(css, { cssTarget: "esnext" }),
    builtByAnApp(css, {}),
  ]);
  return [...selectorsIn(written).difference(selectorsIn(shipped))];
}

test.each(stylesheets)(
  "an app's default build keeps every selector of %s",
  { tags: ["rule:minified-css-keeps-selectors"] },
  async (path) => {
    const css = readFileSync(join(repositoryRoot, path), "utf8");
    expect(await takenAwayByTheDefaultTarget(css)).toEqual([]);
  },
);

test.each([
  ["a:dir(rtl) { rotate: 90deg } b { top: 0 }", ["a:dir(rtl)"]],
  ["@layer x { a:dir(rtl) { rotate: 90deg } }", ["@layer x a:dir(rtl)"]],
  ["a:has(b) { color: red } c { color: red }", []],
  ["a:has(b) { margin: 0 } a:has(b) { margin-top: 4px }", []],
  ["a { text-decoration: underline 2px red; user-select: none }", []],
])(
  "of %s the check reports %j",
  { tags: ["rule:minified-css-keeps-selectors"] },
  async (css, taken) => {
    expect(await takenAwayByTheDefaultTarget(css)).toEqual(taken);
  },
);
