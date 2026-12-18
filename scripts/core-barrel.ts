import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { repositoryRoot } from "#/scripts/repository.ts";
import { commentsIn, descendants, isExported, nameOf, parseAll, ts } from "#/scripts/syntax.ts";

export const barrelFile = "packages/core/src/index.ts";
export const readmeFile = "packages/core/README.md";
export const writeCommand = "node scripts/core-barrel.ts";

const sourceDirectory = "packages/core/src";
const componentModule = /^[A-Z][A-Za-z0-9]*\.tsx$/;
const otherModule = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.tsx?$/;
const publicTag = /^\s*(?:\/\*\*|\*)?\s*@public\b/m;
const lineWidth = 100;
const componentsHeading = "## Components";

type Exported = { readonly name: string; readonly type: boolean };
type Module = { readonly name: string; readonly file: string; readonly exported: Exported[] };
type Component = { readonly name: string; readonly members: readonly Member[] };
type Member = { readonly name: string; readonly component: string };
export type CoreSources = {
  readonly modules: readonly Module[];
  readonly components: readonly Component[];
};

function moduleName(file: string): string {
  return basename(file).replace(/\.tsx?$/, "");
}

function byCodeUnits(one: string, other: string): number {
  return Number(one > other) - Number(one < other);
}

function docCommentOf(source: ts.SourceFile, statement: ts.Statement): string | undefined {
  const start = statement.getStart();
  return commentsIn(source).find(
    ({ end, text }) =>
      text.startsWith("/**") && end <= start && source.text.slice(end, start).trim() === "",
  )?.text;
}

function namesOf(statement: ts.Statement): string[] {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map(({ name }) => name.getText());
  }
  const name = nameOf(statement);
  return name === "" ? [] : [name];
}

function publicExportsOf(source: ts.SourceFile): Exported[] {
  return source.statements.flatMap((statement) =>
    isExported(statement) && publicTag.test(docCommentOf(source, statement) ?? "")
      ? namesOf(statement).map((name) => ({
          name,
          type: ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement),
        }))
      : [],
  );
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

export function readCoreSources(directory = join(repositoryRoot, sourceDirectory)): CoreSources {
  const files = readdirSync(directory)
    .filter((file) => componentModule.test(file) || otherModule.test(file))
    .filter((file) => file !== basename(barrelFile));
  const sources = parseAll(files.map((file) => join(directory, file)));
  const modules = files.map((file, index) => {
    const name = moduleName(file);
    const exported = componentModule.test(file)
      ? [
          { name, type: false },
          { name: `${name}Props`, type: true },
        ]
      : publicExportsOf(sources[index]);
    return { name, file, exported };
  });
  const components = files.flatMap((file, index) =>
    componentModule.test(file)
      ? [{ name: moduleName(file), members: membersOf(moduleName(file), sources[index]) }]
      : [],
  );
  return {
    modules: modules
      .filter(({ exported }) => exported.length > 0)
      .toSorted((one, other) => byCodeUnits(one.name, other.name)),
    components,
  };
}

function exportStatement({ file, exported }: Module): string {
  const specifiers = exported
    .toSorted((one, other) => byCodeUnits(one.name.toLowerCase(), other.name.toLowerCase()))
    .map(({ name, type }) => (type ? `type ${name}` : name));
  const from = `} from "#/src/${file}";`;
  const line = `export { ${specifiers.join(", ")} ${from}`;
  return line.length <= lineWidth
    ? line
    : ["export {", ...specifiers.map((specifier) => `  ${specifier},`), from].join("\n");
}

export function coreBarrel({ modules }: CoreSources): string {
  return `${modules.map(exportStatement).join("\n")}\n`;
}

function componentLine({ name, members }: Component): string {
  const carried = members.map((member) => `\`${member.name}\``).join(", ");
  return `- \`${name}\`, with \`${name}Props\`${carried === "" ? "" : `, carries ${carried}`}`;
}

function componentsSection(components: readonly Component[]): string {
  const carried = new Set(
    components.flatMap(({ members }) => members.map(({ component }) => component)),
  );
  return [
    componentsHeading,
    "",
    `\`${writeCommand}\` writes this list and \`src/index.ts\` from the files in \`src\`: each component, its props type, and the members it carries, each also exported under its own name, such as \`ModalRoot\` for \`Modal.Root\`. The barrel exports by name the declarations of other modules whose doc comment holds \`@public\`.`,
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

if (import.meta.main) {
  const sources = readCoreSources();
  const readme = join(repositoryRoot, readmeFile);
  writeFileSync(join(repositoryRoot, barrelFile), coreBarrel(sources));
  writeFileSync(readme, coreReadme(readFileSync(readme, "utf8"), sources));
}
