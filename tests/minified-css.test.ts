import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { build } from "vite-plus";
import { expect, test } from "vite-plus/test";

const repositoryRoot = join(import.meta.dirname, "..");

const stylesheets = globSync(
  ["packages/*/dist/styles.css", "apps/*/src/**/*.css", "apps/*/.storybook/*.css"],
  { cwd: repositoryRoot },
).toSorted();

type Minifier = { cssTarget?: string };

async function builtByAnApp(css: string, minifier: Minifier): Promise<string[]> {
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
  return text.split(/(?<=[{};])/);
}

async function takenAwayByTheDefaultTarget(css: string): Promise<string[]> {
  const [written, shipped] = await Promise.all([
    builtByAnApp(css, { cssTarget: "esnext" }),
    builtByAnApp(css, {}),
  ]);
  let from = 0;
  return written.filter((piece) => {
    const found = shipped.indexOf(piece, from);
    if (found === -1) return true;
    from = found + 1;
    return false;
  });
}

test.each(stylesheets)(
  "an app's default build keeps every selector and declaration of %s",
  { tags: ["rule:minified-css-keeps-rules"] },
  async (path) => {
    const css = readFileSync(join(repositoryRoot, path), "utf8");
    expect(await takenAwayByTheDefaultTarget(css), basename(path)).toEqual([]);
  },
);

test(
  "a selector that the default build rewrites for older browsers is reported",
  { tags: ["rule:minified-css-keeps-rules"] },
  async () => {
    expect(await takenAwayByTheDefaultTarget("a:dir(rtl) { rotate: 90deg } b { top: 0 }")).toEqual([
      "a:dir(rtl){",
    ]);
  },
);
