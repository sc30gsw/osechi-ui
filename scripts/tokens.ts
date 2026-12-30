import { join } from "node:path";
import valueParser from "postcss-value-parser";
import { repositoryRoot } from "#/scripts/repository.ts";
import { parse, ts } from "#/scripts/syntax.ts";

export const tokensFile = "packages/core/src/tokens.stylex.ts";

const kindByPrefix = [
  ["--osechi-color-", "colour"],
  ["--osechi-radius-", "radius"],
  ["--osechi-spacing-", "spacing"],
  ["--osechi-shadow-", "shadow"],
  ["--osechi-font-family", "font"],
  ["--osechi-duration-", "duration"],
  ["--osechi-ease-", "easing"],
  ["--osechi-font-weight-", "weight"],
  ["--osechi-text-wrap-", "wrap"],
  ["--osechi-cursor-", "cursor"],
  ["--osechi-scale", "factor"],
  ["--osechi-disabled-opacity", "opacity"],
  ["--osechi-font-smoothing-", "smoothing"],
  ["--osechi-line-height-h", "ratio"],
] as const;
const kindOfAnyOtherToken = "length";

export type TokenKind = (typeof kindByPrefix)[number][1] | typeof kindOfAnyOtherToken;

function lineOf(source: ts.SourceFile, node: ts.Node): number {
  return source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
}

const variablesDefiner = "stylex.defineVars";
const constantsDefiner = "stylex.defineConsts";

function nameOf(property: ts.ObjectLiteralElementLike, definer: string): string | undefined {
  if (!ts.isPropertyAssignment(property)) return undefined;
  if (ts.isStringLiteral(property.name)) return property.name.text;
  return definer === constantsDefiner && ts.isIdentifier(property.name)
    ? property.name.text
    : undefined;
}

type TokenDefinition = {
  readonly value: string;
  readonly conditions: Readonly<Record<string, string>>;
};

const defaultCondition = "default";

function stringEntriesOf(
  initializer: ts.Expression,
): readonly (readonly [key: string, value: string])[] | undefined {
  if (!ts.isObjectLiteralExpression(initializer)) return undefined;
  const entries = initializer.properties.map((property) =>
    ts.isPropertyAssignment(property) &&
    (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
    ts.isStringLiteral(property.initializer)
      ? ([property.name.text, property.initializer.text] as const)
      : undefined,
  );
  return entries.every((entry) => entry !== undefined) ? entries : undefined;
}

function definitionOf(initializer: ts.Expression, definer: string): TokenDefinition | undefined {
  if (ts.isStringLiteral(initializer)) return { value: initializer.text, conditions: {} };
  const entries = definer === variablesDefiner ? stringEntriesOf(initializer) : undefined;
  const value = entries?.find(([key]) => key === defaultCondition)?.[1];
  const conditions = entries?.filter(([key]) => key !== defaultCondition) ?? [];
  if (value === undefined || !conditions.every(([key]) => key.startsWith("@media "))) {
    return undefined;
  }
  return { value, conditions: Object.fromEntries(conditions) };
}

export function tokenDefinitions(file: string = tokensFile): Record<string, TokenDefinition> {
  const source = parse(join(repositoryRoot, file));
  const definitions: (readonly [definer: string, property: ts.ObjectLiteralElementLike])[] = [];
  const visit = (node: ts.Node): void => {
    const definer = ts.isCallExpression(node) ? node.expression.getText(source) : undefined;
    if (
      ts.isCallExpression(node) &&
      (definer === variablesDefiner || definer === constantsDefiner) &&
      node.arguments[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      definitions.push(
        ...node.arguments[0].properties.map((property) => [definer, property] as const),
      );
    }
    node.forEachChild(visit);
  };
  visit(source);

  const defined: Record<string, TokenDefinition> = {};
  for (const [definer, property] of definitions) {
    const where = `${file}:${lineOf(source, property)}`;
    const name = nameOf(property, definer);
    const definition = ts.isPropertyAssignment(property)
      ? definitionOf(property.initializer, definer)
      : undefined;
    if (name === undefined || definition === undefined) {
      throw new Error(
        `${where}: write each token as "--osechi-name": "value" or "--osechi-name": { default: "value", "@media (...)": "value" }, and each constant as name: "value".`,
      );
    }
    if (name in defined) {
      throw new Error(`${where}: ${name} is defined twice.`);
    }
    defined[name] = definition;
  }
  if (Object.keys(defined).length === 0) {
    throw new Error(
      `${file}: no tokens were found in a ${variablesDefiner}({ ... }) or ${constantsDefiner}({ ... }) call.`,
    );
  }
  return defined;
}

export function tokenValues(file: string = tokensFile): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tokenDefinitions(file)).map(([name, { value }]) => [name, value]),
  );
}

const perSchemeFunction = "light-dark";

export type SchemeValues = { light: string; dark: string };

function isPerSchemeFunction(node: valueParser.Node): node is valueParser.FunctionNode {
  return node.type === "function" && node.value.toLowerCase() === perSchemeFunction;
}

export function holdsSchemeValues(value: string): boolean {
  let found = false;
  valueParser(value).walk((node) => {
    found ||= isPerSchemeFunction(node);
  });
  return found;
}

function schemeValuesOf(node: valueParser.Node): SchemeValues | undefined {
  if (!isPerSchemeFunction(node)) {
    const same = valueParser.stringify(node);
    return holdsSchemeValues(same) ? undefined : { light: same, dark: same };
  }
  const written: valueParser.Node[][] = [[]];
  for (const inner of node.nodes) {
    if (inner.type === "div" && inner.value === ",") written.push([]);
    else written.at(-1)?.push(inner);
  }
  const [light, dark, ...more] = written.map((nodes) => valueParser.stringify(nodes).trim());
  const isWhole =
    more.length === 0 && ![light, dark].some((each) => !each || holdsSchemeValues(each));
  return isWhole ? { light, dark } : undefined;
}

export function schemeValues(value: string): SchemeValues | undefined {
  if (!holdsSchemeValues(value)) return undefined;
  const parts = valueParser(value.trim()).nodes.map(schemeValuesOf);
  return parts.every((part) => part !== undefined)
    ? {
        light: parts.map(({ light }) => light).join(""),
        dark: parts.map(({ dark }) => dark).join(""),
      }
    : undefined;
}

export function tokenKind(name: string): TokenKind {
  return kindByPrefix.find(([prefix]) => name.startsWith(prefix))?.[1] ?? kindOfAnyOtherToken;
}

const lengthKinds: readonly TokenKind[] = ["radius", "spacing", kindOfAnyOtherToken];

export function isLengthToken(name: string): boolean {
  return lengthKinds.includes(tokenKind(name));
}
