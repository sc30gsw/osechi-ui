import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { componentPackages } from "#/scripts/libraries.ts";
import { manifestAt, repositoryRoot } from "#/scripts/repository.ts";
import {
  descendants,
  isExported,
  moduleSpecifierOf,
  modifierFlags,
  parseAll,
  ts,
} from "#/scripts/syntax.ts";

export const barrelFile = "src/index.ts";
export const functionsFile = "src/functions.ts";
const functionsEntry = "./functions";
const readmeFile = "README.md";
const sourcePrefix = "#/src/";
const writtenModules = [barrelFile, functionsFile].map((file) => basename(file));
export const writeCommand = "node scripts/core-barrel.ts";

const componentModule = /^[A-Z][A-Za-z0-9]*\.tsx$/;
const internalModule = /^internal-/;
const otherModule = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.tsx?$/;
const lineWidth = 100;
const componentsHeading = "## Components";

type Gives = "its tagged statements" | "its public modules";
type Exported = { readonly name: string; readonly type: boolean };
type Module = { readonly name: string; readonly file: string; readonly exported: Exported[] };
type Component = { readonly name: string; readonly members: readonly Member[] };
type Member = { readonly name: string; readonly component: string };
export type CoreSources = {
  readonly modules: readonly Module[];
  readonly components: readonly Component[];
  readonly functions: readonly Module[];
};

function moduleName(file: string): string {
  return basename(file).replace(/\.tsx?$/, "");
}

function byCodeUnits(one: string, other: string): number {
  return Number(one > other) - Number(one < other);
}

function isTagged(statement: ts.Statement): boolean {
  return ts.getJSDocTags(statement).some(ts.isJSDocPublicTag);
}

function declaredNames(statement: ts.Statement): readonly (ts.Node | undefined)[] {
  if (!isExported(statement) || (modifierFlags(statement) & ts.ModifierFlags.Default) !== 0) {
    return [];
  }
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map(({ name }) => name);
  }
  return ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement) ||
    ts.isModuleDeclaration(statement)
    ? [statement.name]
    : [undefined];
}

function isPlainName(name: ts.Node | undefined): name is ts.Identifier {
  return name !== undefined && ts.isIdentifier(name);
}

function namesOf(statement: ts.Statement, source: ts.SourceFile): string[] {
  const names = declaredNames(statement);
  if (names.length === 0 || !names.every(isPlainName)) {
    throw new Error(
      `${relative(repositoryRoot, source.fileName)}: a public statement is not one exported declaration with a plain name. Write one plain declaration, such as \`export const name\` or \`export function name\`, not a destructuring pattern, an export list, a re-export or a default export.`,
    );
  }
  return names.map(({ text }) => text);
}

function publicExportsOf(file: string, source: ts.SourceFile, gives: Gives): Exported[] {
  if (gives === "its public modules" && internalModule.test(file)) return [];
  const typeOnly = new Map<string, boolean>();
  const given = gives === "its tagged statements" ? isTagged : isExported;
  for (const statement of source.statements.filter(given)) {
    const type = ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement);
    for (const name of namesOf(statement, source)) {
      typeOnly.set(name, (typeOnly.get(name) ?? true) && type);
    }
  }
  return [...typeOnly].map(([name, type]) => ({ name, type }));
}

function membersOf(name: string, source: ts.SourceFile): Member[] {
  return descendants(source).flatMap((node) =>
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
    ts.isPropertyAccessExpression(node.left) &&
    ts.isIdentifier(node.left.expression) &&
    node.left.expression.text === name &&
    ts.isIdentifier(node.right)
      ? [{ name: `${name}.${node.left.name.text}`, component: node.right.text }]
      : [],
  );
}

function reachesOnlyPlainModules(
  file: string,
  sources: ReadonlyMap<string, ts.SourceFile>,
  reached = new Set<string>(),
): boolean {
  if (reached.has(file)) return true;
  reached.add(file);
  const source = sources.get(file);
  if (source === undefined || file.endsWith(".tsx")) return false;
  return descendants(source).every((node) => {
    const specifier = moduleSpecifierOf(node);
    if (specifier === undefined) return true;
    return (
      ts.isStringLiteral(specifier) &&
      specifier.text.startsWith(sourcePrefix) &&
      reachesOnlyPlainModules(specifier.text.slice(sourcePrefix.length), sources, reached)
    );
  });
}

export function readCoreSources(
  directory: string,
  gives: Gives = "its tagged statements",
): CoreSources {
  const files = readdirSync(directory)
    .filter((file) => componentModule.test(file) || otherModule.test(file))
    .filter((file) => !writtenModules.includes(file))
    .toSorted((one, other) => byCodeUnits(moduleName(one), moduleName(other)));
  const sources = parseAll(files.map((file) => join(directory, file)));
  const modules = files.map((file, index) => {
    const name = moduleName(file);
    const exported = componentModule.test(file)
      ? [
          { name, type: false },
          { name: `${name}Props`, type: true },
        ]
      : publicExportsOf(file, sources[index], gives);
    return { name, file, exported };
  });
  const exportedValues = new Set(
    modules.flatMap(({ exported }) => exported.filter(({ type }) => !type).map(({ name }) => name)),
  );
  const components = files.flatMap((file, index) =>
    componentModule.test(file)
      ? [
          {
            name: moduleName(file),
            members: membersOf(moduleName(file), sources[index]).filter(({ component }) =>
              exportedValues.has(component),
            ),
          },
        ]
      : [],
  );
  const sourceOf = new Map(files.map((file, index) => [file, sources[index]]));
  const exporting = modules.filter(({ exported }) => exported.length > 0);
  return {
    modules: exporting,
    components,
    functions: exporting.filter(({ file }) => reachesOnlyPlainModules(file, sourceOf)),
  };
}

function exportStatement({ file, exported }: Module): string {
  const specifiers = exported
    .toSorted((one, other) => byCodeUnits(one.name.toLowerCase(), other.name.toLowerCase()))
    .map(({ name, type }) => (type ? `type ${name}` : name));
  const from = `} from "#/src/${file}";`;
  const line = `export { ${specifiers.join(", ")} ${from}`;
  return line.length <= lineWidth || specifiers.length === 1
    ? line
    : ["export {", ...specifiers.map((specifier) => `  ${specifier},`), from].join("\n");
}

function barrelOf(modules: readonly Module[]): string {
  return `${modules.map(exportStatement).join("\n")}\n`;
}

export function coreBarrel({ modules }: CoreSources): string {
  return barrelOf(modules);
}

export function functionsBarrel({ functions }: CoreSources): string {
  return barrelOf(functions);
}

function componentLine({ name, members }: Component): string {
  const carried = members.map((member) => `\`${member.name}\``).join(", ");
  return `- \`${name}\`, with \`${name}Props\`${carried === "" ? "" : `, carries ${carried}`}`;
}

function componentsSection(components: readonly Component[]): string {
  const carried = new Set(
    components.flatMap(({ members }) => members.map(({ component }) => component)),
  );
  const [example] = components;
  const [member] = components.flatMap(({ members }) => members);
  return [
    componentsHeading,
    "",
    [
      `The package exports each component below with its props type, such as \`${example?.name}Props\`.`,
      ...(member === undefined
        ? []
        : [
            `Each member a component carries, such as \`${member.name}\`, is exported under its own name too, such as \`${member.component}\`.`,
          ]),
    ].join(" "),
    "",
    ...components.filter(({ name }) => !carried.has(name)).map(componentLine),
    "",
  ].join("\n");
}

export function coreReadme(current: string, { components }: CoreSources): string {
  const start = current.indexOf(`\n${componentsHeading}\n`);
  if (start === -1) {
    throw new Error(`${readmeFile}: add a ${componentsHeading} heading for ${writeCommand}.`);
  }
  const next = current.indexOf("\n## ", start + 1);
  const end = next === -1 ? current.length : next + 1;
  return `${current.slice(0, start + 1)}${componentsSection(components)}${next === -1 ? "" : "\n"}${current.slice(end)}`;
}

function exportsOf(folder: string): object {
  const { exports } = manifestAt(join(folder, "package.json"));
  return typeof exports === "object" && exports !== null ? exports : {};
}

export function generatedFiles(): { file: string; text: string }[] {
  return componentPackages.flatMap(({ folder, directory, kind }) => {
    const sources = readCoreSources(
      join(directory, "src"),
      kind === "extension" ? "its public modules" : "its tagged statements",
    );
    const readme = readFileSync(join(directory, readmeFile), "utf8");
    return [
      { file: `${folder}/${barrelFile}`, text: coreBarrel(sources) },
      ...(Object.hasOwn(exportsOf(folder), functionsEntry)
        ? [{ file: `${folder}/${functionsFile}`, text: functionsBarrel(sources) }]
        : []),
      { file: `${folder}/${readmeFile}`, text: coreReadme(readme, sources) },
    ];
  });
}

if (import.meta.main) {
  for (const { file, text } of generatedFiles()) writeFileSync(join(repositoryRoot, file), text);
}
