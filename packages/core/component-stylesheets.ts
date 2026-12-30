import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import postcss from "postcss";
import { importClosure } from "../../scripts/import-closure.ts";
import { variablesByModule } from "#/build-pipeline.ts";
import { classesOfVariable } from "#/src/style-prop-table.ts";
import type { VariableRow } from "#/src/variables.ts";

export const baseComponents = ["Box.jsx", "UnstyledButton.jsx"];
const baseStylesheet = "base";
const exportedComponent = /export \{([^}]+)\} from "\.\/([^"]+\.jsx)"/g;
const className = /\.([\w-]+)/g;
const word = /[\w-]+/g;

type Keeps = (names: readonly string[]) => boolean;

const classesIn = (selector: string): string[] =>
  [...selector.matchAll(className)].map(([, name = ""]) => name);

function componentsIn(index: string): (readonly [name: string, file: string])[] {
  return [...index.matchAll(exportedComponent)].flatMap(([, names = "", file = ""]) =>
    names
      .split(",")
      .map((name) => name.trim())
      .filter((name) => /^[A-Z]/.test(name))
      .map((name) => [name, file] as const),
  );
}

function withoutEmptyBlocks(root: postcss.Root): postcss.Root {
  root.walkAtRules((rule) => {
    let block: postcss.Container | postcss.Document | undefined = rule;
    while (block?.type === "atrule" && block.nodes?.length === 0) {
      const parent: typeof block.parent = block.parent;
      block.remove();
      block = parent;
    }
  });
  return root;
}

function endEachStatementWithASemicolon(root: postcss.Root): postcss.Root {
  root.walkAtRules((rule) => {
    if (rule.nodes === undefined && rule.parent) rule.parent.raws.semicolon = true;
  });
  return root;
}

function isKeyframes(node: postcss.Node | undefined): boolean {
  return node instanceof postcss.AtRule && node.name === "keyframes";
}

function sheetOf(css: string, keeps: Keeps): string {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (!isKeyframes(rule.parent) && !keeps(classesIn(rule.selector))) rule.remove();
  });
  root.walkAtRules("property", (rule) => {
    if (!keeps([rule.params.slice(2)])) rule.remove();
  });
  const values: string[] = [];
  root.walkDecls(({ value }) => void values.push(value));
  const read = new Set(values.join(" ").match(word));
  root.walkAtRules("keyframes", (rule) => {
    if (!read.has(rule.params)) rule.remove();
  });
  return endEachStatementWithASemicolon(withoutEmptyBlocks(root)).toString();
}

async function variableClassesIn(directory: string): Promise<Map<string, string[]>> {
  const isASettingOfTheRoot = ([, { property }]: [string, VariableRow]) => property !== undefined;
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

export async function writeComponentStylesheets(
  directory: string,
  css: string,
  compiled: ReadonlySet<string>,
): Promise<void> {
  const variableClasses = await variableClassesIn(directory);
  const everyComponents = new Set([...compiled, ...[...variableClasses.values()].flat()]);
  const classesInFile = new Map<string, string[]>();
  const classesOf = async (file: string): Promise<string[]> => {
    const known = classesInFile.get(file);
    if (known !== undefined) return known;
    const words = (await readFile(file, "utf8")).match(word) ?? [];
    const variables = variableClasses.get(basename(file)) ?? [];
    const classes = [...words.filter((name) => compiled.has(name)), ...variables];
    classesInFile.set(file, classes);
    return classes;
  };
  const ownedBy = async (...entries: string[]): Promise<Set<string>> => {
    const files = importClosure(entries.map((file) => join(directory, file)));
    return new Set((await Promise.all(files.map(classesOf))).flat());
  };

  const inBase = await ownedBy(...baseComponents);
  const ofAComponent = (name: string) => everyComponents.has(name) && !inBase.has(name);
  const folder = join(directory, "styles");
  const write = (name: string, keeps: Keeps) =>
    writeFile(join(folder, `${name}.css`), sheetOf(css, keeps));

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
