import { globSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { repositoryRoot } from "#/scripts/repository.ts";
import {
  aliasDeclarationsOfTypeAt,
  aliasDeclarationsReturnedBy,
  brandedValuesAt,
  nodesOfBrandedType,
  calledDeclaration,
  type ComponentProp,
  declarationsOfSymbol,
  descendants,
  fileOf,
  findAncestor,
  hasCallSignature,
  isPackageFile,
  nameOf,
  openProgram,
  type Program,
  propsOfComponent,
  rereadFiles,
  staticPropertyName,
  symbolOf,
  ts,
  unwrapped,
  virtualFile,
} from "#/scripts/syntax.ts";

export type {
  ComponentProp,
  Control,
  MemberKind,
  NoOp,
  Option,
  Substitute,
} from "#/scripts/syntax.ts";

/** The palettes and shades a prop typed as the library's colour takes, in the library's order. */
type ColorFacts = {
  readonly palettes: readonly string[];
  readonly shades: readonly string[];
};

/**
 * A prop with what the library's own declarations tell about it: whether every element or
 * polymorphic component shares it, the token scale its literals are the keys of, and the
 * palettes and shades it takes when its type is the library's colour.
 */
export type LibraryProp = ComponentProp & {
  readonly shared: boolean;
  readonly scale?: string;
  readonly color?: ColorFacts;
};

export type LibraryComponent = {
  readonly name: string;
  readonly declarations: readonly ts.Node[];
  readonly props: readonly LibraryProp[];
  readonly staticParts: readonly string[];
  readonly partDeclarations: readonly ts.Node[];
};

export type ComponentProps = Readonly<Record<string, readonly LibraryProp[]>>;

export type StaticParts = Readonly<Record<string, readonly string[]>>;

type Library = { readonly props: ComponentProps; readonly staticParts: StaticParts };

export const libraryEntry = join(repositoryRoot, "packages/core/src/index.ts");
export const sharedPropTypes = join(repositoryRoot, "packages/core/src/parts.ts");
const librarySource = dirname(sharedPropTypes);
const colorDeclarations = {
  file: join(librarySource, "colors.ts"),
  alias: "SolixColor",
  table: join(librarySource, "color-table.ts"),
  palettes: "palettes",
  shades: "shades",
} as const;
const scaleDeclarations = {
  file: join(librarySource, "style-prop-table.ts"),
  alias: "Scale",
  tokens: join(librarySource, "tokens.stylex.ts"),
  tokenPrefix: "--solix-",
  props: join(librarySource, "style-props.ts"),
  value: "ScaleValue",
  rowScale: "scale",
} as const;
type VariableArguments = {
  readonly variables: number;
  readonly row: number;
  readonly value: number;
};

/** Where each alias of a variable's prop takes its variables, its row's name and its value. */
const variablePropAliases: Readonly<Record<string, VariableArguments>> = {
  VariableProp: { variables: 0, row: 1, value: 2 },
  GridTypeVariableProp: { variables: 1, row: 2, value: 3 },
};
const sharedProbes = { element: "SharedByEveryElement", polymorphic: "SharedByEveryPolymorphic" };
const librarySourcePattern = "**/*.{ts,tsx}";
const jsxElementSource = `import type { ElementProps, PolymorphicProps } from ${JSON.stringify(sharedPropTypes)};

export const jsxElement = <></>;

export function ${sharedProbes.element}(props: ElementProps<"div", { root: object }>) {
  return jsxElement;
}

export function ${sharedProbes.polymorphic}(props: PolymorphicProps<"div", { root: object }>) {
  return jsxElement;
}
`;
const row = { property: "property", kind: "kind", scale: "scale", aliasOf: "aliasOf" } as const;
const lengthRow = "length";
const withDefaultsName = "withDefaults";
const defaultsTypeName = "Defaults";
const brandMembers = { props: "props", values: "values" } as const;

function namedValueExports(source: ts.SourceFile): ts.Identifier[] {
  return source.statements.flatMap((statement) =>
    ts.isExportDeclaration(statement) &&
    statement.exportClause &&
    ts.isNamedExports(statement.exportClause)
      ? statement.exportClause.elements.flatMap((element) =>
          element.isTypeOnly || !ts.isIdentifier(element.name) ? [] : [element.name],
        )
      : [],
  );
}

function declaredValues(source: ts.SourceFile): ts.Identifier[] {
  return source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .flatMap(({ name }) => (ts.isIdentifier(name) ? [name] : []));
}

function sourceFileOf(program: Program, file: string): ts.SourceFile {
  const source = program.sourceFile(file);
  if (!source) throw new Error(`${file}: TypeScript could not read this file.`);
  return source;
}

export function exportsReturningAJsxElement(
  program: Program,
  elementFile: string,
  entry: string = libraryEntry,
): ts.Identifier[] {
  const jsxElementAliases = declaredValues(sourceFileOf(program, elementFile)).flatMap((name) =>
    aliasDeclarationsOfTypeAt(program, name),
  );
  if (jsxElementAliases.length === 0) {
    throw new Error("TypeScript gives no type alias for a JSX element of this project.");
  }
  return namedValueExports(sourceFileOf(program, entry)).filter((name) =>
    aliasDeclarationsReturnedBy(program, name).some((returned) =>
      jsxElementAliases.includes(returned),
    ),
  );
}

export function librarySources(entry: string = libraryEntry): string[] {
  const directory = dirname(entry);
  const found = globSync(librarySourcePattern, { cwd: directory }).map((file) =>
    join(directory, file),
  );
  return [...new Set([entry, ...found])];
}

export function openLibraryProgram(
  entry: string = libraryEntry,
  files: readonly string[] = [],
): { program: Program; elementFile: string } {
  const elementFile = virtualFile(jsxElementSource, ".tsx");
  return { program: openProgram([entry, elementFile, ...files]), elementFile };
}

function rowField(literal: ts.ObjectLiteralExpression, field: string): string | undefined {
  for (const property of literal.properties) {
    if (!ts.isPropertyAssignment(property) || staticPropertyName(property) !== field) continue;
    return ts.isStringLiteral(property.initializer) ? property.initializer.text : undefined;
  }
  return undefined;
}

function rowDescription(declarations: readonly ts.Node[]): string {
  const [declaration] = declarations;
  if (!declaration || !ts.isPropertyAssignment(declaration)) return "";
  const literal = declaration.initializer;
  if (!ts.isObjectLiteralExpression(literal)) return "";
  const aliasOf = rowField(literal, row.aliasOf);
  if (aliasOf !== undefined) return `The same as \`${aliasOf}\`.`;
  const property = rowField(literal, row.property);
  if (property === undefined) return "";
  const scale = rowField(literal, row.scale);
  const length = rowField(literal, row.kind) === lengthRow;
  const takes = [
    ...(scale === undefined ? [] : [`a key of the \`${scale}\` scale`]),
    ...(length
      ? ["a number of pixels", "any CSS length"]
      : scale === undefined
        ? []
        : ["any value the property takes"]),
  ];
  const listed =
    takes.length > 1 ? `${takes.slice(0, -1).join(", ")} or ${takes.at(-1)}` : takes.join("");
  return takes.length === 0
    ? `Sets the CSS \`${property}\`.`
    : `Sets the CSS \`${property}\`: ${listed}.`;
}

function implementationsOf(program: Program, name: ts.Identifier): ts.Node[] {
  return declarationsOfSymbol(symbolOf(program, name)).filter(
    (declaration) => ts.isFunctionDeclaration(declaration) && declaration.body !== undefined,
  );
}

function isParameter(program: Program, expression: ts.Expression | undefined, of: ts.Node) {
  return (
    expression !== undefined &&
    ts.isIdentifier(expression) &&
    declarationsOfSymbol(symbolOf(program, expression)).includes(of)
  );
}

export type GivenDefaults = {
  readonly call: ts.CallExpression;
  readonly values: ReadonlyMap<ts.Node, string>;
  readonly problems: readonly string[];
};

export function isWithDefaults(program: Program, call: ts.CallExpression): boolean {
  const called = calledDeclaration(program, call);
  return (
    called !== undefined &&
    ts.isFunctionDeclaration(called) &&
    called.name?.text === withDefaultsName &&
    fileOf(called) === sharedPropTypes
  );
}

function isTheDefaultsBrand(declaration: ts.Node): boolean {
  const owner = findAncestor(declaration, ts.isTypeAliasDeclaration);
  return owner?.name.text === defaultsTypeName && fileOf(owner) === sharedPropTypes;
}

export function nodesHoldingDefaults<N extends ts.Node>(
  program: Program,
  nodes: readonly N[],
): N[] {
  return nodesOfBrandedType(program, nodes, isTheDefaultsBrand);
}

export function defaultsBrandAt(program: Program, node: ts.Node) {
  return brandedValuesAt(program, node, isTheDefaultsBrand, brandMembers);
}

export function defaultsAt(program: Program, call: ts.CallExpression): GivenDefaults {
  const [given] = call.arguments;
  const branded = given && defaultsBrandAt(program, given);
  if (branded === undefined) {
    return {
      call,
      values: new Map(),
      problems: [
        "its first argument is not a Defaults that defaultsOf made, so the controls cannot read its defaults. Give it `defaultsOf<Props>()({ … })`.",
      ],
    };
  }
  const values = new Map<ts.Node, string>();
  const problems: string[] = [];
  for (const { name, literal, declarations } of branded) {
    if (literal === undefined || declarations.length === 0) {
      problems.push(
        `it gives ${name} a default that is not one literal of a prop of the props type its Defaults is for, so the controls cannot show it.`,
      );
      continue;
    }
    for (const declaration of declarations) values.set(declaration, literal);
  }
  return { call, values, problems };
}

export function defaultsGivenIn(
  program: Program,
  fn: ts.FunctionDeclaration,
  follow = true,
): GivenDefaults[] {
  const [first] = fn.parameters;
  if (first === undefined || fn.body === undefined) return [];
  return descendants(fn.body).flatMap((node) => {
    if (!ts.isCallExpression(node)) return [];
    const [given, props] = node.arguments;
    if (isWithDefaults(program, node)) {
      return isParameter(program, props, first) ? [defaultsAt(program, node)] : [];
    }
    const called = calledDeclaration(program, node);
    return follow &&
      isParameter(program, given, first) &&
      called !== undefined &&
      ts.isFunctionDeclaration(called) &&
      !isPackageFile(called.getSourceFile().fileName)
      ? defaultsGivenIn(program, called, false)
      : [];
  });
}

function defaultsGivenBy(program: Program, component: ts.Identifier): Map<ts.Node, string> {
  const given = implementationsOf(program, component).flatMap((fn) =>
    ts.isFunctionDeclaration(fn) ? defaultsGivenIn(program, fn) : [],
  );
  const defaults = new Map<ts.Node, string>();
  for (const { call, values } of given) {
    for (const [declaration, value] of values) {
      const earlier = defaults.get(declaration);
      if (earlier !== undefined && earlier !== value) {
        throw new Error(
          `${component.text}: it merges two defaults that give one prop ${earlier} and ${value}, the second in ${relative(repositoryRoot, fileOf(call))}. Give the prop one default.`,
        );
      }
      defaults.set(declaration, value);
    }
  }
  return defaults;
}

function staticPartMembers(program: Program, component: ts.Identifier) {
  const symbol = symbolOf(program, component);
  const type = symbol && program.checker.getTypeOfSymbol(symbol);
  if (!type) return [];
  return program.checker
    .getPropertiesOfType(type)
    .filter((member) =>
      declarationsOfSymbol(member).some((declaration) => hasCallSignature(program, declaration)),
    );
}

function partDeclarationsOf(program: Program, component: ts.Identifier): ts.Node[] {
  return staticPartMembers(program, component).flatMap((member) =>
    declarationsOfSymbol(member).flatMap((declaration) => {
      const assigned = ts.isBinaryExpression(declaration) ? declaration.right : undefined;
      const part = assigned && symbolOf(program, assigned);
      return part ? declarationsOfSymbol(part) : [];
    }),
  );
}

function sharedDeclarations(program: Program, elementFile: string): Set<ts.Node> {
  const probes = sourceFileOf(program, elementFile).statements.flatMap((statement) =>
    ts.isFunctionDeclaration(statement) &&
    statement.name !== undefined &&
    Object.values(sharedProbes).includes(statement.name.text)
      ? [statement.name]
      : [],
  );
  return new Set(
    probes.flatMap((probe) =>
      propsOfComponent(program, probe).flatMap(({ declarations }) => declarations),
    ),
  );
}

function declarationNamed<T extends ts.Node>(
  program: Program,
  file: string,
  name: string,
  test: (node: ts.Node) => node is T,
): T | undefined {
  const source = program.sourceFile(file);
  return (
    source && descendants(source).find((node): node is T => test(node) && nameOf(node) === name)
  );
}

function stringsOfConstList(program: Program, file: string, name: string): string[] {
  const declaration = declarationNamed(program, file, name, ts.isVariableDeclaration);
  const list = declaration?.initializer && unwrapped(declaration.initializer);
  return list && ts.isArrayLiteralExpression(list)
    ? list.elements.flatMap((element) => (ts.isStringLiteral(element) ? [element.text] : []))
    : [];
}

/** Each token scale the library declares, with its keys in the order its tokens declare them. */
function scalesOf(program: Program): Map<string, string[]> {
  const alias = declarationNamed(
    program,
    scaleDeclarations.file,
    scaleDeclarations.alias,
    ts.isTypeAliasDeclaration,
  );
  const names = alias
    ? descendants(alias.type).flatMap((node) =>
        ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal) ? [node.literal.text] : [],
      )
    : [];
  const source = program.sourceFile(scaleDeclarations.tokens);
  const tokens = source
    ? descendants(source).flatMap((node) =>
        ts.isPropertyAssignment(node) && ts.isStringLiteral(node.name) ? [node.name.text] : [],
      )
    : [];
  return new Map(
    names.map((scale) => {
      const prefix = `${scaleDeclarations.tokenPrefix}${scale}-`;
      const keys = tokens.flatMap((token) =>
        token.startsWith(prefix) ? [token.slice(prefix.length)] : [],
      );
      return [scale, keys];
    }),
  );
}

function isTheColorAlias(program: Program, declaration: ts.Node): boolean {
  const type = ts.isPropertySignatureDeclaration(declaration) ? declaration.type : undefined;
  return (
    type !== undefined &&
    ts.isTypeReferenceNode(type) &&
    declarationsOfSymbol(symbolOf(program, type.typeName)).some(
      (aliased) =>
        ts.isTypeAliasDeclaration(aliased) &&
        aliased.name.text === colorDeclarations.alias &&
        fileOf(aliased) === colorDeclarations.file,
    )
  );
}

type Facts = {
  readonly shared: ReadonlySet<ts.Node>;
  readonly scales: ReadonlyMap<string, readonly string[]>;
  readonly palettes: readonly string[];
  readonly shades: readonly string[];
};

function aliasOf(program: Program, type: ts.TypeNode | undefined, file: string) {
  if (type === undefined || !ts.isTypeReferenceNode(type)) return undefined;
  const alias = declarationsOfSymbol(symbolOf(program, type.typeName)).find(
    (declaration) => ts.isTypeAliasDeclaration(declaration) && fileOf(declaration) === file,
  );
  return alias && ts.isTypeAliasDeclaration(alias)
    ? { name: alias.name.text, arguments: type.typeArguments ?? [] }
    : undefined;
}

function literalTextOf(type: ts.TypeNode | undefined): string | undefined {
  return type !== undefined && ts.isLiteralTypeNode(type) && ts.isStringLiteral(type.literal)
    ? type.literal.text
    : undefined;
}

function scaleOfRow(program: Program, variables: ts.TypeNode | undefined, row: string) {
  if (variables === undefined || !ts.isTypeQueryNode(variables)) return undefined;
  const declared = declarationsOfSymbol(symbolOf(program, variables.exprName)).find(
    ts.isVariableDeclaration,
  );
  const call = declared?.initializer && unwrapped(declared.initializer);
  const rows = call && ts.isCallExpression(call) ? call.arguments.at(-1) : undefined;
  if (rows === undefined || !ts.isObjectLiteralExpression(rows)) return undefined;
  const found = rows.properties.find((property) => nameOf(property) === row);
  const fields =
    found && ts.isPropertyAssignment(found) && ts.isObjectLiteralExpression(found.initializer)
      ? found.initializer.properties
      : [];
  const scale = fields.find((field) => nameOf(field) === scaleDeclarations.rowScale);
  return scale && ts.isPropertyAssignment(scale) && ts.isStringLiteral(scale.initializer)
    ? scale.initializer.text
    : undefined;
}

/**
 * The token scale of a prop typed as a variable's prop: the scale its value names through
 * `ScaleValue`, else the scale its variable's row declares.
 */
function scaleOfVariable(program: Program, declaration: ts.Node): string | undefined {
  const type = ts.isPropertySignatureDeclaration(declaration) ? declaration.type : undefined;
  const alias = aliasOf(program, type, scaleDeclarations.props);
  const places = alias && variablePropAliases[alias.name];
  if (alias === undefined || places === undefined) return undefined;
  const variables = alias.arguments[places.variables];
  const row = alias.arguments[places.row];
  const value = alias.arguments[places.value];
  const valueAlias = aliasOf(program, value, scaleDeclarations.props);
  if (valueAlias?.name === scaleDeclarations.value) return literalTextOf(valueAlias.arguments[0]);
  const rowName = literalTextOf(row);
  return rowName === undefined ? undefined : scaleOfRow(program, variables, rowName);
}

function scaleOfAliases(prop: ComponentProp): string | undefined {
  return prop.aliases.find(
    ({ name, declarations, literalArguments }) =>
      name === scaleDeclarations.value &&
      literalArguments.length === 1 &&
      declarations.some((declaration) => fileOf(declaration) === scaleDeclarations.props),
  )?.literalArguments[0];
}

function withFacts(program: Program, prop: ComponentProp, facts: Facts): LibraryProp {
  const shared = prop.declarations.some((declaration) => facts.shared.has(declaration));
  if (prop.declarations.some((declaration) => isTheColorAlias(program, declaration))) {
    const taken = new Set(prop.literals);
    const palettes = facts.palettes.filter((palette) => taken.has(palette));
    const shades = facts.shades.filter((shade) =>
      palettes.some((palette) => taken.has(`${palette}.${shade}`)),
    );
    return { ...prop, shared, color: { palettes, shades } };
  }
  const scale =
    scaleOfAliases(prop) ??
    prop.declarations
      .map((declaration) => scaleOfVariable(program, declaration))
      .find((found) => found !== undefined);
  const keys = scale === undefined ? undefined : facts.scales.get(scale);
  const taken = new Set(prop.literals);
  if (scale === undefined || keys === undefined || !keys.every((key) => taken.has(key))) {
    return { ...prop, shared };
  }
  const others = prop.literals.filter((literal) => !keys.includes(String(literal)));
  return { ...prop, shared, scale, literals: [...keys, ...others] };
}

export function componentsIn(
  program: Program,
  elementFile: string,
  entry: string = libraryEntry,
): LibraryComponent[] {
  const facts: Facts = {
    shared: sharedDeclarations(program, elementFile),
    scales: scalesOf(program),
    palettes: stringsOfConstList(program, colorDeclarations.table, colorDeclarations.palettes),
    shades: stringsOfConstList(program, colorDeclarations.table, colorDeclarations.shades),
  };
  return exportsReturningAJsxElement(program, elementFile, entry).map((name) => ({
    name: name.text,
    declarations: declarationsOfSymbol(symbolOf(program, name)),
    props: propsOfComponent(program, name, {
      describe: rowDescription,
      defaults: defaultsGivenBy(program, name),
    }).map((prop) => withFacts(program, prop, facts)),
    staticParts: staticPartMembers(program, name).map((member) => member.name),
    partDeclarations: partDeclarationsOf(program, name),
  }));
}

function libraryFrom(components: readonly LibraryComponent[]): Library {
  return {
    props: Object.fromEntries(components.map(({ name, props }) => [name, props])),
    staticParts: Object.fromEntries(components.map(({ name, staticParts }) => [name, staticParts])),
  };
}

function libraryOf(entry: string): Library {
  const { program, elementFile } = openLibraryProgram(entry);
  try {
    return libraryFrom(componentsIn(program, elementFile, entry));
  } finally {
    program.dispose();
  }
}

export function componentPropsOf(entry: string): ComponentProps {
  return libraryOf(entry).props;
}

const resolvedLibraries = "solix:resolved-libraries";

/**
 * The Vite config bundles this module through `scripts/story-controls.ts`, and Storybook's
 * `main.ts` imports that file on its own, so two instances of this module read the library and
 * share this cache.
 */
function sharedCache<V>(key: string): Map<string, V> {
  const symbol = Symbol.for(key);
  const found: unknown = Reflect.get(globalThis, symbol);
  if (found instanceof Map) return found;
  const made = new Map<string, V>();
  Reflect.set(globalThis, symbol, made);
  return made;
}

const resolved = sharedCache<Library>(resolvedLibraries);

function resolvedLibrary(entry: string): Library {
  const library = resolved.get(entry) ?? libraryOf(entry);
  resolved.set(entry, library);
  return library;
}

export function rememberLibrary(entry: string, components: readonly LibraryComponent[]): void {
  if (!resolved.has(entry)) resolved.set(entry, libraryFrom(components));
}

export function libraryComponentProps(entry: string = libraryEntry): ComponentProps {
  return resolvedLibrary(entry).props;
}

export function libraryStaticParts(entry: string = libraryEntry): StaticParts {
  return resolvedLibrary(entry).staticParts;
}

export function forgetComponentProps(changed: readonly string[]): void {
  if (resolved.size === 0) return;
  resolved.clear();
  rereadFiles(changed);
}
