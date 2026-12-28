import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import postcss from "postcss";
import { VARIABLES_MODULE } from "#/build-pipeline.mjs";

const baseComponent = "Box";
export const baseStylesheet = "base";
export const componentStylesheetFolder = "styles";

const importedFile = /(?:from|import)\s*\(?["']\.\/([^"']+)["']/g;
const exportedComponent = /export \{([^}]+)\} from "\.\/([^"]+\.jsx)"/g;
const className = /\.([\w-]+)/g;
const word = /[\w-]+/g;

const matches = (text, pattern) => [...text.matchAll(pattern)].map(([, found]) => found);

async function builtScripts(directory) {
  const files = (await readdir(directory)).filter((file) => /\.jsx?$/.test(file));
  return new Map(
    await Promise.all(
      files.map(async (file) => [file, await readFile(join(directory, file), "utf8")]),
    ),
  );
}

function filesBehind(scripts, entry) {
  const reached = new Set([entry]);
  for (const file of reached) {
    for (const imported of matches(scripts.get(file), importedFile)) {
      if (scripts.has(imported)) reached.add(imported);
    }
  }
  return reached;
}

function componentsIn(index) {
  return [...index.matchAll(exportedComponent)].flatMap(([, names, file]) =>
    names
      .split(",")
      .map((name) => name.trim())
      .filter((name) => /^[A-Z]/.test(name))
      .map((name) => [name, file]),
  );
}

function withoutEmptyBlocks(root) {
  root.walkAtRules((rule) => {
    if (rule.nodes === undefined) rule.parent.raws.semicolon = true;
    let block = rule;
    while (block.type === "atrule" && block.name !== "property" && block.nodes?.length === 0) {
      const { parent } = block;
      block.remove();
      block = parent;
    }
  });
  return root;
}

function sheetOf(css, keeps) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (rule.parent.name !== "keyframes" && !keeps(matches(rule.selector, className)))
      rule.remove();
  });
  root.walkAtRules("property", (rule) => {
    if (!keeps([rule.params.slice(2)])) rule.remove();
  });
  const values = [];
  root.walkDecls(({ value }) => void values.push(value));
  const read = new Set(values.join(" ").match(word));
  root.walkAtRules("keyframes", (rule) => {
    if (!read.has(rule.params)) rule.remove();
  });
  return withoutEmptyBlocks(root).toString();
}

export function componentStylesheets({ css, scripts, compiled, variableClasses }) {
  const ownedBy = (entry) => {
    const files = filesBehind(scripts, entry);
    const words = [...files].flatMap((file) => scripts.get(file).match(word) ?? []);
    const variables = [...files].flatMap((file) => variableClasses.get(file) ?? []);
    return new Set([...words.filter((name) => compiled.has(name)), ...variables]);
  };
  const everyComponents = new Set([...compiled, ...[...variableClasses.values()].flat()]);
  const inBase = ownedBy(`${baseComponent}.jsx`);
  const ofAComponent = (name) => everyComponents.has(name) && !inBase.has(name);
  const sheets = componentsIn(scripts.get("index.js")).map(([name, file]) => {
    const owned = ownedBy(file);
    const keeps = (names) =>
      names.some(ofAComponent) && names.filter(ofAComponent).every((each) => owned.has(each));
    return [name, sheetOf(css, keeps)];
  });
  return new Map([[baseStylesheet, sheetOf(css, (names) => !names.some(ofAComponent))], ...sheets]);
}

async function variableClassesIn(directory, files) {
  const built = (file) => import(pathToFileURL(join(directory, file)).href);
  const { baseKey, responsiveKeys, variableClass } = await built("style-prop-table.js");
  const { isVariables } = await built("variables.js");
  const classesOf = ([name, { property, responsive }]) => {
    if (property !== undefined && !property.startsWith("--")) return [];
    return (responsive ? responsiveKeys : [baseKey]).map((key) => variableClass(name, key));
  };
  return new Map(
    await Promise.all(
      files
        .filter((file) => VARIABLES_MODULE.test(file))
        .map(async (file) => [
          file,
          Object.values(await built(file))
            .filter(isVariables)
            .flatMap(({ rows }) => Object.entries(rows).flatMap(classesOf)),
        ]),
    ),
  );
}

export async function writeComponentStylesheets(directory, css, compiled) {
  const scripts = await builtScripts(directory);
  const variableClasses = await variableClassesIn(directory, [...scripts.keys()]);
  const sheets = componentStylesheets({ css, scripts, compiled, variableClasses });
  const folder = join(directory, componentStylesheetFolder);
  await mkdir(folder);
  await Promise.all(
    [...sheets].map(([name, sheet]) => writeFile(join(folder, `${name}.css`), sheet)),
  );
}
