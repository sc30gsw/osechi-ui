import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { createComponent, renderToString } from "@solidjs/web";
import type { Component } from "solid-js";
import { definedVariables } from "#/build-pipeline.ts";
import type * as Colors from "#/src/colors.ts";
import type * as CreateTheme from "#/src/create-theme.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import type * as PartProps from "#/src/part-props.ts";
import type * as PanelMotion from "#/src/panel-motion.ts";
import type * as Parts from "#/src/parts.ts";
import { drawingFileOf } from "../../../tests/support/drawing-modules.ts";
import type * as QueryWidths from "#/src/query-width.ts";
import { sharedLookCall } from "../../../tests/support/shared-look-call.ts";
import type * as StableClass from "#/src/stable-class.ts";
import type * as StyleProps from "#/src/style-props.ts";
import type * as ThemeScales from "#/src/theme-scales.ts";
import type { VariableRow, Variables } from "#/src/variables.ts";
import {
  exportsReturningAJsxElement,
  openLibraryProgram,
} from "../../../scripts/component-props.ts";
import { writeCommand } from "../../../scripts/core-barrel.ts";
import { componentPackages, type NamedLibrary } from "../../../scripts/libraries.ts";
import { repositoryRoot } from "../../../scripts/repository.ts";
import { parse, staticPropertyName, ts } from "../../../scripts/syntax";
import { memberMarkupOf } from "#/tests/markup.ts";

export type ConsumerProps = Record<string, unknown>;

export const dist = join(import.meta.dirname, "../dist");

const builtComponentFile = /^[A-Z][A-Za-z0-9]*\.jsx$/;
const compiledStylesVariable = "styles";
const compiledStylesMarker = "$$css";

type BuiltLibrary = Pick<NamedLibrary, "kind" | "folder" | "directory"> & {
  dist: string;
  components: string[];
};

const builtLibraries: BuiltLibrary[] = componentPackages.map(({ kind, folder, directory }) => {
  const built = join(directory, "dist");
  const components = readdirSync(built)
    .filter((file) => builtComponentFile.test(file))
    .map((file) => basename(file, ".jsx"));
  if (components.length === 0) {
    throw new Error(`${built}: build the library first; it holds no <Name>.jsx component.`);
  }
  return { kind, folder, directory, dist: built, components };
});

const libraryOfComponent = new Map<string, BuiltLibrary>();
for (const built of builtLibraries) {
  for (const name of built.components) {
    const earlier = libraryOfComponent.get(name);
    if (earlier !== undefined) {
      throw new Error(
        `${built.folder}: ${name} is a component of ${earlier.folder} too. Give it another name.`,
      );
    }
    libraryOfComponent.set(name, built);
  }
}

export const builtComponents: string[] = [...libraryOfComponent.keys()].sort();

function builtFileOf(name: string): string {
  const built = libraryOfComponent.get(name);
  if (built === undefined) throw new Error(`${name}: no component library builds it.`);
  return join(built.dist, `${name}.jsx`);
}

export const library = Object.assign(
  {},
  ...(await Promise.all(builtLibraries.map((built) => import(join(built.dist, "index.js"))))),
) as LibraryExports;

const builtComponentModules: Record<string, unknown>[] = await Promise.all(
  builtComponents.map((name) => import(builtFileOf(name))),
);

export function isBuiltComponent(exported: unknown): boolean {
  return builtComponentModules.some((module) => Object.values(module).includes(exported));
}

export const { handledKeys: builtHandledKeys } = (await import(
  join(dist, "part-props.js")
)) as typeof PartProps;

export const { rootPart: builtRootPart } = (await import(join(dist, "parts.js"))) as typeof Parts;

const { resolveColor } = (await import(join(dist, "colors.js"))) as typeof Colors;

export const defaultColorClasses: ReadonlySet<string> = new Set(
  resolveColor({ variants: [], default: "filled" }, {}, {}).classes,
);

export const themeModule = (await import(join(dist, "create-theme.js"))) as typeof CreateTheme;
export const themeScalesModule = (await import(
  join(dist, "theme-scales.js")
)) as typeof ThemeScales;

export const { panelMotionClass: builtPanelMotionClass } = (await import(
  join(dist, "panel-motion.js")
)) as typeof PanelMotion;

export const { stableClass: builtStableClass } = (await import(
  join(dist, "stable-class.js")
)) as typeof StableClass;

export const builtQueryWidth = (await import(join(dist, "query-width.js"))) as typeof QueryWidths;

export const { resolveVariables: builtResolveVariables } = (await import(
  join(dist, "style-props.js")
)) as typeof StyleProps;

export const builtStylesheet = readFileSync(join(dist, "styles.css"), "utf8");

export const builtVariables = await definedVariables(dist);

type VariableOf = { of: Variables; name: string; row: VariableRow };

function rowsOf(variables: readonly Variables[]): VariableOf[] {
  return variables.flatMap((of) =>
    Object.entries(of.rows).map(([name, row]) => ({ of, name, row })),
  );
}

export const coreVariableRows: readonly VariableOf[] = rowsOf(builtVariables);

export const libraryOutputs = await Promise.all(
  builtLibraries.map(async (built) => ({
    ...built,
    stylesheet: readFileSync(join(built.dist, "styles.css"), "utf8"),
    variableRows: rowsOf(await definedVariables(built.dist)),
  })),
);

export const variableRows: readonly VariableOf[] = libraryOutputs.flatMap(
  (output) => output.variableRows,
);

export const variableNames = variableRows.map(({ name }) => name);

export function builtSource(name: string): string {
  return readFileSync(builtFileOf(name), "utf8");
}

const builtByName: Record<string, unknown> = library;

function exportsReturningTheJsxElement(): string[] {
  const { program, elementFile } = openLibraryProgram();
  try {
    return exportsReturningAJsxElement(program, elementFile).map(({ text }) => {
      if (!(text in builtByName)) {
        throw new Error(
          `${text}: a component library exports it from its source, and its build does not. Build the library again.`,
        );
      }
      return text;
    });
  } finally {
    program.dispose();
  }
}

let componentExportNames: string[] | undefined;

export function componentExports(): string[] {
  componentExportNames ??= exportsReturningTheJsxElement();
  return componentExportNames;
}

export function builtNamed(name: string): Component<ConsumerProps> {
  const built = builtByName[name];
  if (typeof built !== "function") {
    const generate = existsSync(join(import.meta.dirname, "../src", `${name}.tsx`))
      ? ` Run ${writeCommand}, which writes the barrel.`
      : "";
    throw new Error(`packages/core/dist/index.js: export the component ${name}.${generate}`);
  }
  return built as Component<ConsumerProps>;
}

type Carried = { carrier: string; member: string };

export const carriedComponents: Record<string, Carried> = Object.fromEntries(
  builtComponents.flatMap((carrier) =>
    Object.entries(builtNamed(carrier)).flatMap(([member, carried]) =>
      builtComponents
        .filter((name) => name !== carrier && builtByName[name] === carried)
        .map((name): [string, Carried] => [name, { carrier, member }]),
    ),
  ),
);

export type Around = {
  carrier: string;
  props: ConsumerProps;
  within?: { name: string; props: ConsumerProps };
};

function created(name: string, props: ConsumerProps, around: Around | undefined) {
  if (around === undefined) return createComponent(builtNamed(name), props);
  const { within } = around;
  return createComponent(builtNamed(around.carrier), {
    ...around.props,
    get children() {
      if (within === undefined) return createComponent(builtNamed(name), props);
      return createComponent(builtNamed(within.name), {
        ...within.props,
        get children() {
          return createComponent(builtNamed(name), props);
        },
      });
    },
  });
}

export function renderBuilt(name: string, props: ConsumerProps): string {
  return renderToString(() => created(name, props, undefined));
}

export function renderBuiltCarrier(around: Around, name: string, props: ConsumerProps): string {
  return renderToString(() => created(name, props, around));
}

export function renderBuiltWithin(around: Around, name: string, props: ConsumerProps): string {
  const member = builtStableClass(name, "");
  const inCarrier = memberMarkupOf(
    renderToString(() => created(name, props, around)),
    builtStableClass(around.carrier, ""),
    member,
  );
  return around.within === undefined
    ? inCarrier
    : memberMarkupOf(inCarrier, builtStableClass(around.within.name, ""), member);
}

export function renderBuiltUnder(
  theme: object,
  name: string,
  props: ConsumerProps,
  around: Around | undefined,
): string {
  return renderToString(() =>
    createComponent(builtNamed("OsechiProvider"), {
      theme,
      get children() {
        return created(name, props, around);
      },
    }),
  );
}

export function renderBuiltHeadless(
  name: string,
  props: ConsumerProps,
  around: Around | undefined,
): string {
  return renderToString(() =>
    createComponent(builtNamed("HeadlessOsechiProvider"), {
      get children() {
        return created(name, props, around);
      },
    }),
  );
}

export function renderBuiltTwice(
  name: string,
  props: ConsumerProps,
  around: Around | undefined,
): string {
  return renderToString(() => [created(name, props, around), created(name, props, around)]);
}

function keyOf(property: ts.ObjectLiteralElementLike, where: string): string {
  const name = staticPropertyName(property);
  if (name !== undefined) return name;
  throw new Error(`${where}: write every key of the compiled styles as a name or a string.`);
}

function initializerOf(source: ts.SourceFile, variable: string): ts.Expression | undefined {
  return source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find((declaration) => declaration.name.getText() === variable)?.initializer;
}

function builtFileImporting(source: ts.SourceFile, name: string): string | undefined {
  const specifier = source.statements.filter(ts.isImportDeclaration).find(({ importClause }) => {
    const bindings = importClause?.namedBindings;
    return (
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some((element) => element.name.text === name)
    );
  })?.moduleSpecifier;
  return specifier !== undefined && ts.isStringLiteral(specifier)
    ? join(dirname(source.fileName), specifier.text)
    : undefined;
}

function compiledStylesIn(
  source: ts.SourceFile,
  variable: string,
  where: string,
): ts.ObjectLiteralExpression[] {
  const imported = builtFileImporting(source, variable);
  if (imported !== undefined) return compiledStylesIn(parse(imported), variable, where);
  const initializer = initializerOf(source, variable);
  if (initializer !== undefined && ts.isObjectLiteralExpression(initializer)) return [initializer];
  const joined = sharedLookCall(initializer);
  if (joined !== undefined) {
    return [joined.look, joined.own].flatMap((given) =>
      compiledStylesIn(source, given.getText(), where),
    );
  }
  throw new Error(`${where}: compile the styles to \`const ${variable} = { ... }\`.`);
}

function classesIn(entry: ts.ObjectLiteralElementLike, where: string): string[] {
  if (keyOf(entry, where) === compiledStylesMarker) return [];
  if (!ts.isPropertyAssignment(entry)) {
    throw new Error(`${where}: write each compiled style as \`key: "classes"\`.`);
  }
  if (entry.initializer.kind === ts.SyntaxKind.NullKeyword) return [];
  if (!ts.isStringLiteral(entry.initializer)) {
    throw new Error(`${where}: compile ${entry.getText()} to a string of class names.`);
  }
  return entry.initializer.text.split(/\s+/).filter((found) => found !== "");
}

function sharedStyle(
  shared: ts.PropertyAccessExpression,
  file: string,
): ts.ObjectLiteralExpression | undefined {
  const module = parse(file)
    .statements.filter(ts.isImportDeclaration)
    .find(({ importClause }) => {
      const named = importClause?.namedBindings;
      return (
        named !== undefined &&
        ts.isNamedImports(named) &&
        named.elements.some(({ name }) => name.text === shared.expression.getText())
      );
    });
  if (module === undefined || !ts.isStringLiteral(module.moduleSpecifier)) return undefined;
  const from = join(dirname(file), module.moduleSpecifier.text);
  const where = relative(repositoryRoot, from);
  const style = compiledStylesIn(parse(from), compiledStylesVariable, where)
    .flatMap(({ properties }) => [...properties])
    .find((property) => keyOf(property, where) === shared.name.text);
  return style !== undefined &&
    ts.isPropertyAssignment(style) &&
    ts.isObjectLiteralExpression(style.initializer)
    ? style.initializer
    : undefined;
}

function styleOf(
  part: ts.ObjectLiteralElementLike,
  file: string,
  where: string,
): ts.ObjectLiteralExpression {
  const given = ts.isPropertyAssignment(part) ? part.initializer : undefined;
  const style =
    given !== undefined && ts.isPropertyAccessExpression(given) ? sharedStyle(given, file) : given;
  if (style === undefined || !ts.isObjectLiteralExpression(style)) {
    throw new Error(`${where}: compile ${part.getText()} to an object of class names.`);
  }
  return style;
}

export function compiledClassesOf(name: string): Record<string, string[]> {
  const file = join(dirname(builtFileOf(name)), `${drawingFileOf(name)}.jsx`);
  const where = relative(repositoryRoot, file);
  const written = compiledStylesIn(parse(file), compiledStylesVariable, where);
  const drawn = written.at(-1)?.properties.map((part) => keyOf(part, where)) ?? [];
  const classes = new Map<string, string[]>();
  for (const styles of written) {
    for (const part of styles.properties.filter((each) => drawn.includes(keyOf(each, where)))) {
      const key = keyOf(part, where);
      classes.set(key, [
        ...(classes.get(key) ?? []),
        ...styleOf(part, file, where).properties.flatMap((entry) => classesIn(entry, where)),
      ]);
    }
  }
  return Object.fromEntries(classes);
}
