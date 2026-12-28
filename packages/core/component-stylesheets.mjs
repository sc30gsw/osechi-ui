import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import postcss from "postcss";
import { importClosure } from "../../scripts/import-closure.ts";
import { variablesByModule } from "#/build-pipeline.mjs";

const baseComponents = ["Box.jsx", "UnstyledButton.jsx"];
const baseStylesheet = "base";
const exportedComponent = /export \{([^}]+)\} from "\.\/([^"]+\.jsx)"/g;
const className = /\.([\w-]+)/g;
const word = /[\w-]+/g;

const classesIn = (selector) => [...selector.matchAll(className)].map(([, name]) => name);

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
    let block = rule;
    while (block.type === "atrule" && block.nodes?.length === 0) {
      const { parent } = block;
      block.remove();
      block = parent;
    }
  });
  return root;
}

function endEachStatementWithASemicolon(root) {
  root.walkAtRules((rule) => {
    if (rule.nodes === undefined) rule.parent.raws.semicolon = true;
  });
  return root;
}

function sheetOf(css, keeps) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (rule.parent.name !== "keyframes" && !keeps(classesIn(rule.selector))) rule.remove();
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
  return endEachStatementWithASemicolon(withoutEmptyBlocks(root)).toString();
}

async function variableClassesIn(directory) {
  const { classesOfVariable } = await import(
    pathToFileURL(join(directory, "style-prop-table.js")).href
  );
  const isASettingOfTheRoot = ([, { property }]) => property !== undefined;
  return new Map(
    [...(await variablesByModule(directory))].map(([file, groups]) => [
      file,
      groups.flatMap(({ rows }) =>
        Object.entries(rows)
          .filter((row) => !isASettingOfTheRoot(row))
          .flatMap(([name, row]) => classesOfVariable(name, row)),
      ),
    ]),
  );
}

export async function writeComponentStylesheets(directory, css, compiled) {
  const variableClasses = await variableClassesIn(directory);
  const everyComponents = new Set([...compiled, ...[...variableClasses.values()].flat()]);
  const classesInFile = new Map();
  const classesOf = async (file) => {
    if (!classesInFile.has(file)) {
      const words = (await readFile(file, "utf8")).match(word) ?? [];
      const variables = variableClasses.get(basename(file)) ?? [];
      classesInFile.set(file, [...words.filter((name) => compiled.has(name)), ...variables]);
    }
    return classesInFile.get(file);
  };
  const ownedBy = async (...entries) => {
    const files = importClosure(entries.map((file) => join(directory, file)));
    return new Set((await Promise.all(files.map(classesOf))).flat());
  };

  const inBase = await ownedBy(...baseComponents);
  const ofAComponent = (name) => everyComponents.has(name) && !inBase.has(name);
  const folder = join(directory, "styles");
  const write = (name, keeps) => writeFile(join(folder, `${name}.css`), sheetOf(css, keeps));

  await mkdir(folder);
  await write(baseStylesheet, (names) => !names.some(ofAComponent));
  for (const [name, file] of componentsIn(await readFile(join(directory, "index.js"), "utf8"))) {
    const owned = await ownedBy(file);
    await write(name, (names) => {
      const own = names.filter(ofAComponent);
      return own.length > 0 && own.every((each) => owned.has(each));
    });
  }
}
