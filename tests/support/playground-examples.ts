import { basename } from "node:path";
import { descendants, importsOf, staticPropertyName, ts } from "#/scripts/syntax.ts";

type Parts = Readonly<Record<string, readonly string[]>>;
type OwnProps = Readonly<Record<string, readonly string[]>>;
type Sources = ReadonlyMap<string, ts.SourceFile>;

const ownImport = "#/src/";
const rawValues = "PrimitivesSection.tsx";

function tagsOf(component: string, parts: Parts): string[] {
  const owner = Object.keys(parts).find(
    (name) =>
      name !== component &&
      component.startsWith(name) &&
      parts[name]?.includes(component.slice(name.length)),
  );
  if (owner === undefined) return [component];
  const part = component.slice(owner.length);
  return [component, `${owner}.${part}`, propsOfPart(part)];
}

function propsOfPart(part: string): string {
  return `${part.charAt(0).toLowerCase()}${part.slice(1)}Props`;
}

function filesReadFrom(file: string, sources: Sources, read = new Set<string>()): Set<string> {
  if (read.has(file)) return read;
  read.add(file);
  const source = sources.get(file);
  if (source === undefined) return read;
  for (const { specifier } of importsOf(source)) {
    if (!specifier.startsWith(ownImport)) continue;
    const imported = specifier.slice(ownImport.length);
    if (sources.has(imported)) filesReadFrom(imported, sources, read);
  }
  return read;
}

function keysWrittenIn(source: ts.Node): string[] {
  return descendants(source).flatMap((node) => {
    if (!ts.isPropertyAssignment(node) && !ts.isShorthandPropertyAssignment(node)) return [];
    const name = staticPropertyName(node);
    return name === undefined ? [] : [name];
  });
}

type Given = { readonly names: readonly string[]; readonly spread: boolean };

function propsGivenIn(source: ts.SourceFile): Map<string, Given> {
  const given = new Map<string, Given>();
  const add = (tag: string, names: readonly string[], spread: boolean) => {
    const before = given.get(tag);
    given.set(tag, {
      names: [...(before?.names ?? []), ...names],
      spread: spread || before?.spread === true,
    });
  };
  for (const node of descendants(source)) {
    if (!ts.isJsxOpeningElement(node) && !ts.isJsxSelfClosingElement(node)) continue;
    const attributes = node.attributes.properties;
    add(
      node.tagName.getText(),
      attributes.flatMap((attribute) =>
        ts.isJsxAttribute(attribute) ? [attribute.name.getText()] : [],
      ),
      attributes.some(ts.isJsxSpreadAttribute),
    );
    for (const attribute of attributes) {
      if (!ts.isJsxAttribute(attribute) || !attribute.name.getText().endsWith("Props")) continue;
      add(attribute.name.getText(), keysWrittenIn(attribute), false);
    }
  }
  return given;
}

export function propsWithoutExample(
  props: OwnProps,
  parts: Parts,
  sources: Sources,
): Record<string, string[]> {
  const given = new Map([...sources].map(([file, source]) => [file, propsGivenIn(source)]));
  const keys = new Map([...sources].map(([file, source]) => [file, keysWrittenIn(source)]));
  return Object.fromEntries(
    Object.entries(props).flatMap(([component, names]) => {
      const tags = tagsOf(component, parts);
      const shown = new Set(
        [...given].flatMap(([file, tagsGiven]) => {
          const used = tags.flatMap((tag) => tagsGiven.get(tag) ?? []);
          const spread = used.some((given) => given.spread);
          return [
            ...used.flatMap((given) => given.names),
            ...(spread ? [...filesReadFrom(file, sources)] : []).flatMap(
              (read) => keys.get(read) ?? [],
            ),
          ];
        }),
      );
      const missing = names.filter((name) => !shown.has(name)).sort();
      return missing.length === 0 ? [] : [[component, missing] as const];
    }),
  );
}

export function creatorsWithoutExample(creators: readonly string[], sources: Sources): string[] {
  const called = new Set(
    [...sources].flatMap(([file, source]) =>
      basename(file) === rawValues
        ? []
        : descendants(source).flatMap((node) =>
            ts.isCallExpression(node) && ts.isIdentifier(node.expression)
              ? [node.expression.text]
              : [],
          ),
    ),
  );
  return creators.filter((name) => !called.has(name)).sort();
}

export function creatorsExportedBy(entries: readonly ts.SourceFile[]): string[] {
  const names = entries.flatMap((entry) =>
    entry.statements.flatMap((statement) =>
      ts.isExportDeclaration(statement) &&
      statement.exportClause !== undefined &&
      ts.isNamedExports(statement.exportClause)
        ? statement.exportClause.elements.flatMap((element) =>
            element.isTypeOnly || !/^create[A-Z]/.test(element.name.text)
              ? []
              : [element.name.text],
          )
        : [],
    ),
  );
  return [...new Set(names)].sort();
}
