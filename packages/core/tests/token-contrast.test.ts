import { readdirSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import { linkedSource } from "#/build-pipeline.ts";
import {
  colorVariantTable,
  filledShades,
  isShade,
  namedPalettes as palettes,
  type Palette,
  paletteToken,
  type Shade,
  primaryName,
  primaryPalette,
  shadeProperty,
  shades,
  variantAttribute,
} from "#/src/color-table.ts";
import { stableClass, stableClassPrefix } from "#/src/stable-class.ts";
import { componentDrawnIn } from "../../../tests/support/drawing-modules.ts";
import { typographyStyles } from "#/src/typography-look.ts";
import { sharedLookCall } from "../../../tests/support/shared-look-call.ts";
import { colorContrastRule, partContrasts } from "../../../tests/support/contrast-exceptions.ts";
import {
  componentPart,
  contrastFolder,
  type ContrastKind,
  inPalette,
  inScheme,
  rootOf,
  variantPart,
} from "../../../tests/support/contrast-parts.ts";
import { colorContrastRuleOf } from "../../../tests/support/contrast-rule.ts";
import { ruleReadFromDisk } from "../../../tests/support/contrast-rule-on-disk.ts";
import {
  contrastOn,
  cssNumber,
  linearSrgb,
  oklchText,
  parsedOklch,
  type Oklch,
} from "../../../tests/support/oklch";
import { componentPackages } from "../../../scripts/libraries.ts";
import { fileNamedBy, insideOf, namesAPackage } from "../../../scripts/subpath";
import {
  isLengthToken,
  schemeValues,
  tokenKind,
  tokensFile,
  tokenValues,
} from "../../../scripts/tokens";
import { descendants, parse, parseText, ts } from "../../../scripts/syntax";

type Minimum = { ratio: number; criterion: string };
type Conditional = Map<string, ts.Expression>;
type Block = { name: string; properties: Map<string, Conditional> };
type Side = {
  property: string;
  token: string | undefined;
  written: string;
  transparent?: boolean;
  slot?: string;
  shade?: Shade;
};
type Pairing = {
  where: string;
  part: string;
  variants: readonly string[];
  foreground: Side;
  background: Side;
  minimum: Minimum;
};

const textMinimum = 4.5;
const minimumContrast: [property: RegExp, minimum: Minimum][] = [
  [/^color$/, { ratio: textMinimum, criterion: "WCAG 1.4.3" }],
  [
    /^(?:border\w*Color|border-(?:block|inline)|outlineColor)$/,
    { ratio: 3, criterion: "WCAG 1.4.11" },
  ],
];
const pageBackground = "--osechi-color-body";
const graphicMinimum: Minimum = { ratio: 3, criterion: "WCAG 1.4.11" };

const drawnOverAPart = partContrasts.flatMap(([, part]) => part.drawnOverAPart ?? []);

const drawsAnIconAlone = (component: string, name: string, condition: string) =>
  name === "root" &&
  ((component === "CloseButton" &&
    condition.startsWith('[data-variant="subtle"]') &&
    !condition.includes(":has(> :nth-child(2))")) ||
    (component === "InputClearButton" &&
      condition.startsWith("[data-default-look]") &&
      !condition.includes(":has(> :nth-child(2))")) ||
    (component === "PaginationDots" && condition === ":has(> [data-dots])"));

const repositoryRoot = join(import.meta.dirname, "../../..");
const sourceDirectory = dirname(tokensFile);
const variantColorsFile = join(repositoryRoot, sourceDirectory, "variant-colors.stylex.ts");
const variantBorderFile = join(repositoryRoot, sourceDirectory, "variant-border.stylex.ts");
const primaryColorsFile = join(repositoryRoot, sourceDirectory, "primary-colors.stylex.ts");
const focusRingFile = join(repositoryRoot, sourceDirectory, "focus-ring.stylex.ts");
const tabsColorsFile = join(repositoryRoot, sourceDirectory, "tabs-colors.stylex.ts");
const paginationLookFile = join(repositoryRoot, sourceDirectory, "pagination-look.stylex.ts");
const rangeColorsFile = join(repositoryRoot, "packages/dates/src/internal-range.stylex.ts");

const remLength = /^\d+(?:\.\d+)?rem$/;
const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];
const gamutTolerance = 1e-4;

const tokens: Record<string, string> = {
  ...tokenValues(),
  ...Object.fromEntries(
    shades.map((shade) => [
      paletteToken(primaryName, shade),
      tokenValues()[paletteToken(primaryPalette, shade)],
    ]),
  ),
};
const colourTokens = Object.keys(tokens).filter((name) => tokenKind(name) === "colour");
const shadowTokens = Object.keys(tokens).filter((name) => tokenKind(name) === "shadow");
const variants = Object.entries(colorVariantTable);
const lengthTokens = Object.keys(tokens).filter(isLengthToken);
const shadowLength = String.raw`(?:0|-?${cssNumber}rem)`;
const oneShadow = new RegExp(`^(?:inset )?(?:${shadowLength} ){2,4}${oklchText}$`);
const commaOutsideBrackets = /,\s*(?![^(]*\))/;

const fillPerScheme =
  /^var\(--osechic-in-dark, var\((?<light>--[\w-]+)\)\) var\(--osechic-in-light, oklch\(from var\((?<dark>--[\w-]+)\) (?<lightness>[\d.]+) min\(c, (?<chroma>[\d.]+)\) h\)\)$/;
const betweenTheEnds = "the fill between the ends of a range";

function fillBetweenTheEnds(): string {
  const written = tokenValues(relative(repositoryRoot, rangeColorsFile))["between"] ?? "";
  const { light = "", dark = "", lightness, chroma } = fillPerScheme.exec(written)?.groups ?? {};
  const inLight = schemeValues(tokens[light])?.light;
  const inDark = parsedOklch(schemeValues(tokens[dark])?.dark ?? "");
  if (inLight === undefined || inDark === undefined) {
    throw new Error(`rangeColors.between is "${written}", which this test cannot measure.`);
  }
  return `light-dark(${inLight}, oklch(${lightness} ${Math.min(inDark.chroma, Number(chroma))} ${inDark.hue}))`;
}

const namedColours: Readonly<Record<string, string>> = {
  [betweenTheEnds]: fillBetweenTheEnds(),
  black: "light-dark(oklch(0 0 0), oklch(0 0 0))",
  white: "light-dark(oklch(1 0 0), oklch(1 0 0))",
};

function valueIn(name: string, scheme: Scheme): string | undefined {
  return schemeValues(tokens[name] ?? namedColours[name])?.[scheme];
}

function colourIn(name: string, scheme: Scheme): Oklch | undefined {
  const value = valueIn(name, scheme);
  return value === undefined ? undefined : parsedOklch(value);
}

function constantNamed(source: ts.SourceFile, name: string): ts.Expression | undefined {
  return source.statements
    .filter(ts.isVariableStatement)
    .flatMap(({ declarationList }) => declarationList.declarations)
    .find((declaration) => declaration.name.getText() === name)?.initializer;
}

function withoutItsType(expression: ts.Expression): ts.Expression {
  return ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression)
    ? withoutItsType(expression.expression)
    : expression;
}

type Access = ts.PropertyAccessExpression | ts.ElementAccessExpression;

function isAccess(expression: ts.Expression): expression is Access {
  return ts.isPropertyAccessExpression(expression) || ts.isElementAccessExpression(expression);
}

function memberName(expression: Access): string {
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text;
  const key = expression.argumentExpression;
  return ts.isStringLiteral(key) ? key.text : key.getText();
}

function memberOf(expression: Access): ts.Expression | undefined {
  if (!ts.isIdentifier(expression.expression)) return undefined;
  const file = importedFrom(expression.expression);
  const constant = constantNamed(
    file === undefined ? expression.getSourceFile() : parse(file),
    expression.expression.text,
  );
  const written = constant && withoutItsType(constant);
  const members = written && ts.isCallExpression(written) ? written.arguments[0] : written;
  return members && ts.isObjectLiteralExpression(members)
    ? members.properties
        .filter(ts.isPropertyAssignment)
        .find(({ name }) => keyText(name) === memberName(expression))?.initializer
    : undefined;
}

function writtenAs(expression: ts.Expression): string {
  if (isAccess(expression)) {
    const member = memberOf(expression);
    return member === undefined ? expression.getText() : writtenAs(member);
  }
  if (ts.isStringLiteral(expression)) return expression.text;
  if (ts.isTemplateExpression(expression)) {
    return [
      expression.head.text,
      ...expression.templateSpans.map(
        (span) => `${writtenAs(span.expression)}${span.literal.text}`,
      ),
    ].join("");
  }
  const constant = ts.isIdentifier(expression)
    ? constantNamed(expression.getSourceFile(), expression.text)
    : undefined;
  return constant === undefined ? expression.getText() : writtenAs(constant);
}

function keyText(name: ts.PropertyName): string {
  if (ts.isComputedPropertyName(name)) return writtenAs(name.expression);
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : name.getText();
}

function isNull(value: ts.Expression): boolean {
  return value.kind === ts.SyntaxKind.NullKeyword;
}

function withoutTheMouseQuery(value: ts.Expression): ts.Expression {
  if (!ts.isObjectLiteralExpression(value) || value.properties.length !== 2) return value;
  const given = (key: string) =>
    value.properties.filter(ts.isPropertyAssignment).find(({ name }) => keyText(name) === key)
      ?.initializer;
  const byDefault = given("default");
  const forAMouse = given("@media (hover: hover)");
  return byDefault !== undefined && isNull(byDefault) && forAMouse !== undefined
    ? forAMouse
    : value;
}

function conditional(given: ts.Expression, nested = false): Conditional {
  const value = withoutTheMouseQuery(given);
  if (!ts.isObjectLiteralExpression(value)) return new Map([["default", value]]);
  return new Map(
    writtenOut(value)
      .filter(ts.isPropertyAssignment)
      .filter(
        ({ name, initializer }) => nested || keyText(name) === "default" || !isNull(initializer),
      )
      .flatMap((property) => {
        const condition = keyText(property.name);
        return [...conditional(property.initializer, true)].map(([within, each]) =>
          within === "default"
            ? ([condition, each] as const)
            : ([condition === "default" ? within : `${condition}${within}`, each] as const),
        );
      }),
  );
}

function objectWritten(expression: ts.Expression): ts.ObjectLiteralExpression {
  if (ts.isObjectLiteralExpression(expression)) return expression;
  const constant = ts.isIdentifier(expression)
    ? constantNamed(expression.getSourceFile(), expression.text)
    : undefined;
  const object = constant && ts.isAsExpression(constant) ? constant.expression : constant;
  if (object !== undefined && ts.isObjectLiteralExpression(object)) return object;
  throw new Error(
    `${expression.getText()} is no object of its own file, so its colours go unread.`,
  );
}

function writtenOut(style: ts.ObjectLiteralExpression): ts.ObjectLiteralElementLike[] {
  return style.properties.flatMap((property) =>
    ts.isSpreadAssignment(property) ? writtenOut(objectWritten(property.expression)) : [property],
  );
}

function blocksIn(name: string, style: ts.ObjectLiteralExpression): Block[] {
  const properties = new Map<string, Conditional>();
  const pseudoElements: Block[] = [];
  for (const property of writtenOut(style).filter(ts.isPropertyAssignment)) {
    const key = keyText(property.name);
    if (key.startsWith("::") && ts.isObjectLiteralExpression(property.initializer)) {
      pseudoElements.push(...blocksIn(`${name}${key}`, property.initializer));
    } else {
      properties.set(key, conditional(property.initializer));
    }
  }
  return [{ name, properties }, ...pseudoElements];
}

function withTheSharedLook(source: ts.SourceFile, written: Block[], variable = "styles"): Block[] {
  const joined = sharedLookCall(constantNamed(source, variable));
  if (joined === undefined) return written;
  const { look } = joined;
  const own = withTheSharedLook(source, written, joined.own.getText());
  const file = ts.isIdentifier(look) ? importedFrom(look) : undefined;
  if (file === undefined) throw new Error(`${look.getText()} is imported from no file.`);
  const shared = constantNamed(parse(file), look.getText());
  if (shared === undefined) throw new Error(`${file} has no constant named ${look.getText()}.`);
  const partOf = ({ name }: Block) => name.split("::", 1)[0];
  const drawn = new Set(own.map(partOf));
  const blocks = new Map(
    blocksWrittenIn(shared)
      .filter((block) => drawn.has(partOf(block)))
      .map((block) => [block.name, block.properties]),
  );
  for (const { name, properties } of own) {
    blocks.set(name, new Map([...(blocks.get(name) ?? []), ...properties]));
  }
  return [...blocks].map(([name, properties]) => ({ name, properties }));
}

function blocksWrittenIn(written: ts.Node): Block[] {
  const blocks: Block[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && node.expression.getText() === "stylex.create") {
      const [styles] = node.arguments;
      if (styles && ts.isObjectLiteralExpression(styles)) {
        for (const block of styles.properties.filter(ts.isPropertyAssignment)) {
          blocks.push(...blocksIn(keyText(block.name), objectWritten(block.initializer)));
        }
      }
    }
    node.forEachChild(visit);
  };
  visit(written);
  return blocks;
}

function importedStyles(source: ts.SourceFile): string | undefined {
  const written = source.statements
    .filter(ts.isVariableStatement)
    .flatMap(({ declarationList }) => [...declarationList.declarations])
    .find(({ name }) => ts.isIdentifier(name) && name.text === "styles")?.initializer;
  const [first] = written && ts.isObjectLiteralExpression(written) ? written.properties : [];
  const look = first && ts.isPropertyAssignment(first) ? first.initializer : undefined;
  return look && ts.isPropertyAccessExpression(look) && ts.isIdentifier(look.expression)
    ? importedFrom(look.expression)
    : undefined;
}

function stylexBlocks(source: ts.SourceFile): Block[] {
  const elsewhere = importedStyles(source);
  const imported =
    elsewhere && looksOfOneComponent.has(elsewhere) ? stylexBlocks(parse(elsewhere)) : [];
  return [...imported, ...withTheSharedLook(source, blocksWrittenIn(source))];
}

function minimumFor(property: string): Minimum | undefined {
  return minimumContrast.find(([pattern]) => pattern.test(property))?.[1];
}

const simpleSelector = /\[[^\]]+\]|:[\w-]+(?:\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|(?!\())/g;

function selectorsOf(condition: string): string[] | undefined {
  const selectors = condition.match(simpleSelector);
  return selectors && selectors.join("") === condition ? selectors : undefined;
}

function nearestWithin(values: Conditional, condition: string): string | undefined {
  const wanted = selectorsOf(condition);
  if (wanted === undefined) return undefined;
  return [...values.keys()]
    .map((key) => ({ key, selectors: selectorsOf(key) }))
    .filter(({ selectors }) => selectors?.every((each) => wanted.includes(each)))
    .sort((one, other) => (other.selectors?.length ?? 0) - (one.selectors?.length ?? 0))[0]?.key;
}

function valueUnder(values: Conditional, condition: string): ts.Expression | undefined {
  return values.get(condition) ?? values.get(nearestWithin(values, condition) ?? "default");
}

const variableAlone = /^var\((--[\w-]+)\)$/;

function variableIn(root: Block | undefined, value: ts.Expression): Conditional | undefined {
  if (ts.isPropertyAccessExpression(value)) return root?.properties.get(value.getText());
  const name = ts.isStringLiteral(value) ? variableAlone.exec(value.text)?.[1] : undefined;
  return name === undefined ? undefined : root?.properties.get(name);
}

function resolvedIn(
  root: Block | undefined,
  value: ts.Expression | undefined,
  condition: string,
): ts.Expression | undefined {
  const variable = value && variableIn(root, value);
  return variable === undefined
    ? value
    : resolvedIn(root, valueUnder(variable, condition), condition);
}

function together(condition: string, within: string): string {
  const [own, added] = [selectorsOf(condition), selectorsOf(within)];
  if (within === "default") return condition;
  return own === undefined || added === undefined
    ? within
    : [...new Set([...own, ...added])].join("");
}

function keyOf(value: ts.Expression): string | undefined {
  if (ts.isPropertyAccessExpression(value)) return value.name.text;
  return ts.isElementAccessExpression(value) && ts.isStringLiteral(value.argumentExpression)
    ? value.argumentExpression.text
    : undefined;
}

function fileOf(importer: string, specifier: string): string | undefined {
  const { directory = "" } =
    componentPackages.find(({ directory: each }) => insideOf(each, importer)) ?? {};
  return namesAPackage(specifier)
    ? linkedSource(directory, specifier)
    : fileNamedBy(importer, specifier);
}

function importedFrom(identifier: ts.Identifier): string | undefined {
  const source = identifier.getSourceFile();
  const declaration = source.statements.filter(ts.isImportDeclaration).find((statement) => {
    const bindings = statement.importClause?.namedBindings;
    return (
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some(({ name }) => name.text === identifier.text)
    );
  });
  return declaration && ts.isStringLiteral(declaration.moduleSpecifier)
    ? fileOf(source.fileName, declaration.moduleSpecifier.text)
    : undefined;
}

const readProperty = /^var\((?:--[\w-]+, ?var\()?(--[\w-]+)\)?\)$/;

function constantValue(value: ts.Expression, file: string): string | undefined {
  const key = keyOf(value);
  if (
    key === undefined ||
    !(ts.isPropertyAccessExpression(value) || ts.isElementAccessExpression(value)) ||
    !ts.isIdentifier(value.expression) ||
    importedFrom(value.expression) !== file
  ) {
    return undefined;
  }
  return tokenValues(relative(repositoryRoot, file))[key];
}

function constantReadBy(value: ts.Expression, file: string): string | undefined {
  return readProperty.exec(constantValue(value, file) ?? "")?.[1];
}

const takesTheTextColour = /^(?:currentColor|inherit|var\(--[\w-]+, inherit\))$/;

function tokenForAWord(word: string, property: string | undefined): string | undefined {
  if (property === "backgroundColor" && word === "transparent") return pageBackground;
  if (property === "color" && takesTheTextColour.test(word)) return "--osechi-color-text";
  return Object.hasOwn(namedColours, word) ? word : undefined;
}

function tokenReferencedBy(
  value: ts.Expression | undefined,
  property?: string,
): string | undefined {
  if (value === undefined) return undefined;
  if (ts.isStringLiteral(value)) return tokenForAWord(value.text, property);
  if (ts.isTemplateExpression(value) && value.head.text === givenLinkColourElse) {
    return tokenReferencedBy(value.templateSpans[0]?.expression, property);
  }
  if (keyOf(value) === "between" && constantValue(value, rangeColorsFile) !== undefined) {
    return betweenTheEnds;
  }
  const read = [primaryColorsFile, focusRingFile, tabsColorsFile, paginationLookFile]
    .map((file) => constantReadBy(value, file))
    .find((name) => name !== undefined);
  if (read !== undefined) return read;
  const written = colourWrittenIn(value);
  if (written !== undefined) return tokenReferencedBy(withoutItsType(written), property);
  const key = ts.isElementAccessExpression(value) ? keyOf(value) : undefined;
  return key !== undefined && key in tokens ? key : undefined;
}

const fallbackVariantSlot =
  /^var\(--[\w-]+,\s*(?:var\(--[\w-]+,\s*)?var\((--osechic-variant-[\w-]+)\)\)?\)$/;

const givenLinkColourElse = "var(--link-color, ";
const readsWithFallback = /^var\(--[\w-]+, $/;

function colourWrittenIn(value: ts.Expression): ts.Expression | undefined {
  if (!ts.isTemplateExpression(value)) return undefined;
  if (readsWithFallback.test(value.head.text)) return value.templateSpans[0]?.expression;
  if (!value.head.text.startsWith("color-mix(")) return undefined;
  const [share, rest] = value.templateSpans;
  return share !== undefined &&
    /^ (?:var\(--[\w-]+, 0%\)|calc\(var\(--[\w-]+, 0%\) [*/] \d+\)), $/.test(share.literal.text) &&
    rest?.literal.text === ")"
    ? rest?.expression
    : undefined;
}

const colourOfABorder = / var\((--osechic-variant-[\w-]+)\)$/;

function slotReferencedBy(value: ts.Expression | undefined): string | undefined {
  if (value === undefined) return undefined;
  const direct = constantReadBy(value, variantColorsFile);
  if (direct !== undefined) return direct;
  const border = colourOfABorder.exec(constantValue(value, variantBorderFile) ?? "")?.[1];
  if (border !== undefined) return border;
  if (ts.isTemplateExpression(value) && readsWithFallback.test(value.head.text)) {
    return slotReferencedBy(value.templateSpans[0]?.expression);
  }
  return ts.isStringLiteral(value) ? fallbackVariantSlot.exec(value.text)?.[1] : undefined;
}

const shadeReads: ReadonlyMap<string, Shade> = new Map(
  [...shades.map((shade) => [shade, shade] as const), ...Object.entries(filledShades)].map(
    ([name, shade]) => [`var(${shadeProperty(name)})`, shade] as const,
  ),
);

const lookSetByTheRootOf = Object.entries({ "stepper-look.stylex.ts": "Stepper" }).map(
  ([look, component]) => ({
    look: join(repositoryRoot, sourceDirectory, look),
    root: stylexBlocks(parse(join(repositoryRoot, sourceDirectory, `${component}.tsx`))).find(
      ({ name }) => name === "root",
    ),
  }),
);

function shadeThroughALook(value: ts.Expression): Shade | undefined {
  for (const { look, root } of lookSetByTheRootOf) {
    const inherited = constantReadBy(value, look);
    if (inherited === undefined) continue;
    const given = root?.properties.get(inherited)?.get("default");
    return given === undefined ? shadeReads.get(`var(${inherited})`) : shadeReferencedBy(given);
  }
  return undefined;
}

function shadeReferencedBy(value: ts.Expression | undefined): Shade | undefined {
  if (value === undefined) return undefined;
  return ts.isStringLiteral(value) ? shadeReads.get(value.text) : shadeThroughALook(value);
}

function isInherit(value: ts.Expression | undefined): boolean {
  return (
    value !== undefined &&
    ts.isStringLiteral(value) &&
    value.text !== "currentColor" &&
    takesTheTextColour.test(value.text)
  );
}

function side(
  property: string,
  values: Conditional,
  condition: string,
  root: Block | undefined,
): Side {
  const written = valueUnder(values, condition);
  const resolved = resolvedIn(root, written, condition);
  return {
    property,
    slot: slotReferencedBy(resolved),
    shade: shadeReferencedBy(resolved),
    token: tokenReferencedBy(resolved, property),
    transparent:
      resolved !== undefined &&
      ts.isStringLiteral(resolved) &&
      /^(?:[\d.]+rem solid )?transparent$/.test(resolved.text),
    written:
      written !== undefined && resolved !== written
        ? `${written.getText()}, which the root block sets to ${resolved?.getText() ?? "nothing"}`
        : (written?.getText() ?? "nothing"),
  };
}

function showsTheRoot(property: string, value: ts.Expression): boolean {
  return (
    isInherit(value) ||
    (property === "backgroundColor" && ts.isStringLiteral(value) && value.text === "transparent")
  );
}

function overTheRoot(
  property: string,
  values: Conditional,
  fromRoot: Conditional | undefined,
): Conditional {
  if (fromRoot === undefined) return values;
  const own = new Map([...values].filter(([, value]) => !showsTheRoot(property, value)));
  const behind = [...values]
    .filter(([, value]) => showsTheRoot(property, value))
    .flatMap(([condition]) =>
      [...fromRoot].map(([within, value]) => [together(condition, within), value] as const),
    )
    .filter(([condition]) => !own.has(condition));
  return new Map([...own, ...behind]);
}

function conditionsOf(values: Conditional, root: Block | undefined): string[] {
  return [...values].flatMap(([condition, value]) => {
    const variable = variableIn(root, value);
    return variable === undefined
      ? [condition]
      : [condition, ...conditionsOf(variable, root).map((within) => together(condition, within))];
  });
}

const thePage: Side = { property: "the page", token: pageBackground, written: pageBackground };

function slotToken(
  slot: string,
  palette: Palette,
  slots: Readonly<Record<string, string>>,
): { token: string; fromAShade: boolean } | undefined {
  const written = slots[slot];
  const value = Object.entries(filledShades).find(([name]) => name === written)?.[1] ?? written;
  if (value === undefined || value === "transparent" || value === "none") return undefined;
  return isShade(value)
    ? { token: paletteToken(palette, value), fromAShade: true }
    : { token: value, fromAShade: false };
}

function inEachPalette(pairing: Pairing): Pairing[] {
  const { foreground, background } = pairing;
  if (foreground.shade === undefined && background.shade === undefined) return [pairing];
  return palettes.map((palette) => {
    const resolve = (given: Side): Side =>
      given.shade === undefined ? given : { ...given, token: paletteToken(palette, given.shade) };
    return {
      ...pairing,
      where: `${pairing.where} with color="${palette}"`,
      part: inPalette(palette, pairing.part),
      foreground: resolve(foreground),
      background: resolve(background),
    };
  });
}

function inEachPaletteAndVariant(pairing: Pairing): Pairing[] {
  const { foreground, background } = pairing;
  if (foreground.slot === undefined && background.slot === undefined) return [pairing];
  return palettes.flatMap((palette) =>
    variants.flatMap(([variant, { palette: slots }]): Pairing[] => {
      if (!pairing.variants.includes(variant)) return [];
      let fromAShade = false;
      const resolve = (given: Side): Side | undefined => {
        if (given.slot === undefined) return given;
        const found = slotToken(given.slot, palette, slots);
        if (found === undefined) return undefined;
        fromAShade ||= found.fromAShade;
        return {
          ...given,
          token: found.token,
          written: `${given.written}, which is ${found.token}`,
        };
      };
      const front = resolve(foreground);
      if (front === undefined) return [];
      const back = resolve(background) ?? thePage;
      return [
        {
          ...pairing,
          where: `${pairing.where} with color="${palette}" variant="${variant}"`,
          part: variantPart(fromAShade ? palette : undefined, variant),
          foreground: front,
          background: back,
        },
      ];
    }),
  );
}

function drawnOutside(property: string, offset: ts.Expression | undefined): boolean {
  if (property !== "outlineColor") return false;
  const length =
    offset && (constantValue(offset, focusRingFile) ?? offset.getText().replace(/^["'`]/, ""));
  return !length?.startsWith("-");
}

function isTransparent({ transparent }: Side): boolean {
  return transparent === true;
}

const variantName = new RegExp(`\\[${variantAttribute}="([\\w-]+)"\\]`, "g");

function variantsNamedIn(condition: string): string[] {
  return [...condition.matchAll(variantName)].flatMap(([, variant]) => variant ?? []);
}

function variantsTakenIn(source: ts.SourceFile): readonly string[] {
  const list = descendants(source)
    .filter(ts.isPropertyAssignment)
    .find(({ name }) => name.getText() === "variants")?.initializer;
  const from = source.statements.filter(ts.isImportDeclaration).find(({ importClause }) => {
    const bindings = importClause?.namedBindings;
    return (
      list !== undefined &&
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some(({ name }) => name.text === list.getText())
    );
  })?.moduleSpecifier;
  const constant =
    list &&
    from &&
    ts.isStringLiteral(from) &&
    constantNamed(
      parse(join(repositoryRoot, sourceDirectory, from.text.replace("#/src/", ""))),
      list.getText(),
    );
  const items = constant && ts.isAsExpression(constant) ? constant.expression : constant;
  return items && ts.isArrayLiteralExpression(items) && items.elements.every(ts.isStringLiteral)
    ? items.elements.filter(ts.isStringLiteral).map(({ text }) => text)
    : variants.map(([variant]) => variant);
}

function variantsUnder(
  condition: string,
  conditions: ReadonlySet<string>,
  taken: readonly string[],
): readonly string[] {
  const named = variantsNamedIn(condition);
  if (named.length > 0) return named;
  const own = condition === "default" ? [] : selectorsOf(condition);
  if (own === undefined) return taken;
  const namedBeside = [...conditions].flatMap((each) => {
    const others =
      selectorsOf(each)?.filter((selector) => variantsNamedIn(selector).length === 0) ?? [];
    return new Set(own).symmetricDifference(new Set(others)).size === 0
      ? variantsNamedIn(each)
      : [];
  });
  return taken.filter((variant) => !namedBeside.includes(variant));
}

const onThePageAtItsEdge = ({ foreground, background }: Pairing): boolean =>
  foreground.property.startsWith("border") && foreground.token === background.token;

function isTheBrowsersBorder(property: string, values: Conditional, condition: string): boolean {
  const byDefault = values.get("default");
  return (
    property.startsWith("border") &&
    byDefault !== undefined &&
    isNull(byDefault) &&
    valueUnder(values, condition) === byDefault
  );
}

function orThePage(background: Side): Side {
  return isTransparent(background) ? thePage : background;
}

const systemColours: ReadonlySet<string> = new Set(["CanvasText", "GrayText", "Highlight"]);

const forcedColors = "@media (forced-colors: active)";

const isTheUsersOwn = (condition: string, values: Conditional): boolean => {
  const written = values.get(condition) ?? values.get(forcedColors);
  return (
    condition.startsWith(forcedColors) &&
    written !== undefined &&
    ts.isStringLiteral(written) &&
    systemColours.has(written.text)
  );
};

function variantFixedOn(source: ts.SourceFile, part: string): string | undefined {
  const fixed = descendants(source)
    .filter(ts.isJsxAttributes)
    .filter(({ properties }) =>
      properties.some(
        (given) =>
          ts.isJsxSpreadAttribute(given) &&
          ts.isCallExpression(given.expression) &&
          given.expression.expression.getText() === "part" &&
          given.expression.arguments[0]?.getText() === `"${part}"`,
      ),
    )
    .flatMap(({ properties }) => properties.filter(ts.isJsxAttribute))
    .find(({ name }) => name.getText() === "variant")?.initializer;
  return fixed && ts.isStringLiteral(fixed) ? fixed.text : undefined;
}

function underItsFixedVariant(values: Conditional, variant: string | undefined): Conditional {
  if (variant === undefined) return values;
  const always = `[${variantAttribute}="${variant}"]`;
  return new Map(
    [...values].map(([condition, value]) => [condition.replace(always, "") || "default", value]),
  );
}

const pickedInTheBrowser = (file: string, { written }: Side) =>
  file === "packages/core/src/Mark.tsx" && written === `"var(--mark-text)"`;

const partsOfAWhole: readonly {
  readonly component: string;
  readonly whole: string;
  readonly over?: Readonly<Record<string, string>>;
  readonly neverAlone?: readonly string[];
}[] = [
  {
    component: "EmptyStateIndicator",
    whole: "EmptyState",
    neverAlone: ["[data-variant]"],
  },
  { component: "TableTd", whole: "Table" },
  {
    component: "TableTh",
    whole: "Table",
    over: { ":is(thead > tr > *, tfoot > tr > *)": "--osechi-color-surface-secondary" },
  },
  { component: "TimelineItem", whole: "Timeline" },
];

function withVariablesOf(whole: string, own: Block | undefined): Block {
  const root = stylexBlocks(parse(join(repositoryRoot, sourceDirectory, `${whole}.tsx`))).find(
    ({ name }) => name === "root",
  );
  return {
    name: "root",
    properties: new Map([
      ...[...(root?.properties ?? [])].filter(([property]) => property.startsWith("--")),
      ...(own?.properties ?? []),
    ]),
  };
}

const boxColour = /^(?:backgroundColor|border\w*Color)$/;

function ofThePartItCopies(
  blocks: readonly Block[],
  name: string,
  property: string,
  values: Conditional,
): Conditional {
  const only = values.size === 1 ? values.get("default") : undefined;
  const copies = only !== undefined && ts.isStringLiteral(only) && only.text === "inherit";
  if (!copies || !boxColour.test(property) || !name.includes("::")) return values;
  const part = blocks.find((block) => block.name === name.slice(0, name.indexOf("::")));
  return part?.properties.get(property) ?? values;
}

function pairingsIn(
  file: string,
  source: ts.SourceFile = parse(join(repositoryRoot, file)),
): Pairing[] {
  const component = componentDrawnIn(basename(file, ".tsx"));
  const blocks = stylexBlocks(source);
  const taken = variantsTakenIn(source);
  const ownRoot = blocks.find(({ name }) => name === "root");
  const {
    whole,
    over: behind,
    neverAlone = [],
  } = partsOfAWhole.find((each) => each.component === component) ?? {};
  const root = whole === undefined ? ownRoot : withVariablesOf(whole, ownRoot);
  return blocks.flatMap(({ name, properties: written }) => {
    const variant = variantFixedOn(source, name);
    const properties = new Map(
      [...written].map(([property, given]) => {
        const values = underItsFixedVariant(
          ofThePartItCopies(blocks, name, property, given),
          variant,
        );
        return [
          property,
          name === "root" || !written.has("backgroundColor")
            ? values
            : overTheRoot(property, values, root?.properties.get(property)),
        ];
      }),
    );
    const over = drawnOverAPart.filter(
      (graphic) => graphic.component === component && graphic.name === name,
    );
    const background = (
      over.length > 0 ? blocks.find((block) => block.name === over[0].part)?.properties : properties
    )?.get("backgroundColor");
    const foregrounds = [...properties].flatMap(([property, values]) => {
      const minimum = minimumFor(property);
      return minimum
        ? [
            {
              property,
              values,
              minimum: over.length > 0 && !over[0].isText ? graphicMinimum : minimum,
            },
          ]
        : [];
    });
    const conditions = new Set(
      [...foregrounds.map(({ values }) => values), ...(background ? [background] : [])].flatMap(
        (values) => conditionsOf(values, root),
      ),
    );
    const ownConditions = new Set(
      [...properties.values()].flatMap((values) => conditionsOf(values, ownRoot)),
    );
    const partUnder = (condition: string): string =>
      whole === undefined || ownConditions.has(condition)
        ? componentPart(component, name, condition)
        : `${componentPart(whole, "root", condition)} ${componentPart(component, name, "default")}`;
    const offset = properties.get("outlineOffset");
    const isThrough = (part: string, condition: string) =>
      part === "root" && behind !== undefined && condition in behind;
    return [...conditions]
      .filter((condition) => !neverAlone.includes(condition))
      .filter(
        (condition) =>
          over.length === 0 || over.some(({ shownIn }) => condition.startsWith(shownIn)),
      )
      .flatMap((condition) =>
        foregrounds
          .filter(
            ({ property, values }) =>
              !isTheBrowsersBorder(property, values, condition) &&
              !isTheUsersOwn(condition, values),
          )
          .map(({ property, values, minimum }) => ({
            where: `${file} styles.${name} (${condition})`,
            part: partUnder(condition),
            variants: variantsUnder(condition, conditions, taken),
            foreground: side(property, values, condition, root),
            background: isThrough(name, condition)
              ? { property: "what is behind", token: behind?.[condition], written: condition }
              : background && !drawnOutside(property, offset && valueUnder(offset, condition))
                ? orThePage(side("backgroundColor", background, condition, root))
                : thePage,
            minimum:
              property === "color" && drawsAnIconAlone(component, name, condition)
                ? graphicMinimum
                : minimum,
          }))
          .filter(
            ({ foreground }) => !isTransparent(foreground) && !pickedInTheBrowser(file, foreground),
          )
          .flatMap(inEachPalette)
          .flatMap(inEachPaletteAndVariant)
          .map((pairing) =>
            onThePageAtItsEdge(pairing) ? { ...pairing, background: thePage } : pairing,
          ),
      );
  });
}

const onlyElement = /^:where\(([^:]*)\)$/;
const onlyColorToken =
  /^var\((?:--osechi-color-surface-[\w-]+, ?var\()?(--osechi-color-[\w-]+)\)?\)$/;

function typographyPairings(): Pairing[] {
  const rules = typographyStyles.map(([selector, declarations]) => ({
    element: onlyElement.exec(selector)?.[1] ?? selector,
    declarations,
  }));
  return rules.flatMap(({ element, declarations }) => {
    const around = rules.find((rule) => element.startsWith(`${rule.element} `));
    const color = declarations.color ?? around?.declarations.color;
    if (color === undefined || color === "inherit") return [];
    const background = declarations["background-color"] ?? `var(${pageBackground})`;
    return [
      {
        where: `packages/core/src/typography-look.ts ${element}`,
        part: `${rootOf("Typography")} ${element}`,
        variants: [],
        foreground: { property: "color", token: onlyColorToken.exec(color)?.[1], written: color },
        background: {
          property: "background-color",
          token: onlyColorToken.exec(background)?.[1],
          written: background,
        },
        minimum: { ratio: textMinimum, criterion: "WCAG 1.4.3" },
      },
    ];
  });
}

const componentFiles = componentPackages.flatMap(({ directory }) =>
  readdirSync(join(directory, "src"))
    .filter((entry) => entry.endsWith(".tsx"))
    .sort()
    .map((entry) => join(directory, "src", entry)),
);

const importedLooks = componentFiles.map((file) => importedStyles(parse(file)));
const looksOfOneComponent = new Set(
  importedLooks.filter((file) => importedLooks.indexOf(file) === importedLooks.lastIndexOf(file)),
);

const pairings = [
  ...componentFiles
    .filter((file) => !looksOfOneComponent.has(file))
    .flatMap((file) => pairingsIn(relative(repositoryRoot, file))),
  ...typographyPairings(),
];

test("every colour token is written in OKLCH, once for the light scheme and once for the dark", () => {
  const violations = colourTokens
    .filter((name) => schemes.some((scheme) => colourIn(name, scheme) === undefined))
    .map(
      (name) =>
        `${name} is "${tokens[name]}" in ${tokensFile}. Write it as light-dark(<light>, <dark>), each oklch(L C H), or oklch(L C H / A) for a translucent colour.`,
    );

  expect(colourTokens.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("every other token is a length in rem, so it means the same wherever it is used", () => {
  const violations = lengthTokens
    .filter((name) => !remLength.test(tokens[name]))
    .map(
      (name) =>
        `${name} is "${tokens[name]}" in ${tokensFile}. Write a length in rem, or name the token --osechi-color-* if it is a colour.`,
    );

  expect(lengthTokens.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("the line height of each heading is a length in rem over the heading's own font size, so its lines keep their distance at another size", () => {
  const ratios = Object.keys(tokens).filter((name) => tokenKind(name) === "ratio");
  const violations = ratios.filter((name) => {
    const fontSize = tokens[name.replace("line-height", "font-size")].replace("rem", "");
    return !new RegExp(`^calc\\(${cssNumber} / ${RegExp.escape(fontSize)}\\)$`).test(tokens[name]);
  });

  expect(ratios).toHaveLength(6);
  expect(violations).toEqual([]);
});

test("every shadow token is, in each scheme, a list of shadows, each two to four lengths in rem or 0, after inset or not, and then an OKLCH colour", () => {
  const violations = shadowTokens
    .filter((name) =>
      schemes.some(
        (scheme) =>
          !valueIn(name, scheme)
            ?.split(commaOutsideBrackets)
            .every((shadow) => oneShadow.test(shadow)),
      ),
    )
    .map(
      (name) =>
        `${name} is "${tokens[name]}" in ${tokensFile}. Write each shadow as inset or nothing, its offsets, blur and spread in rem or 0, then light-dark(oklch(L C H / A), oklch(L C H / A)), and separate the shadows with commas.`,
    );

  expect(shadowTokens.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("every colour token lies inside sRGB in both schemes", () => {
  const violations = colourTokens.flatMap((name) =>
    schemes.flatMap((scheme) => {
      const colour = colourIn(name, scheme);
      if (!colour) return [];
      const channels = linearSrgb(colour);
      const inside = channels.every(
        (channel) => channel >= -gamutTolerance && channel <= 1 + gamutTolerance,
      );
      return inside
        ? []
        : [
            `${name} is "${valueIn(name, scheme)}" in the ${scheme} scheme, outside sRGB (linear red, green, blue ${channels.map((channel) => channel.toFixed(4)).join(", ")}). Lower its chroma in ${tokensFile}.`,
          ];
    }),
  );

  expect(violations).toEqual([]);
});

const contrastExceptions = partContrasts.flatMap(([, part]) => part.exceptions ?? []);
const belowItsMinimum = new Set<string>();

function pairKey(
  foreground: string,
  background: string,
  scheme: Scheme,
  kind: ContrastKind,
  drawnIn: string,
): string {
  return `${kind} ${foreground} on ${background} in the ${scheme} scheme, drawn in ${drawnIn}`;
}

function kindOf(minimum: Minimum): ContrastKind {
  return minimum.ratio === textMinimum ? "text" : "edge";
}

const excepted = new Set(
  contrastExceptions.map(({ foreground, background, scheme, kind, drawnIn }) =>
    pairKey(foreground, background, scheme, kind, drawnIn),
  ),
);

function measured({ where, part, foreground, background, minimum }: Pairing): string[] {
  const front = foreground.token;
  const back = background.token;
  if (front === undefined || back === undefined) {
    return [foreground, background]
      .filter(({ token }) => token === undefined)
      .map(
        ({ property, written }) =>
          `${where}: ${property} is ${written}, which is not a token. Use a --osechi-color-* token from ${tokensFile}.`,
      );
  }
  return schemes.flatMap((scheme) => {
    const frontColour = colourIn(front, scheme);
    const backColour = colourIn(back, scheme);
    const page = colourIn(pageBackground, scheme);
    const pair = `${foreground.property} ${front} on ${background.property} ${back} in the ${scheme} scheme`;
    if (!frontColour || !backColour || page?.alpha !== 1) {
      return [
        `${where}: ${pair} cannot be measured. Make both OKLCH colours, and ${pageBackground} opaque, in ${tokensFile}.`,
      ];
    }
    const ratio = contrastOn(frontColour, backColour, page);
    if (ratio >= minimum.ratio) return [];
    const key = pairKey(front, back, scheme, kindOf(minimum), inScheme(scheme, part));
    belowItsMinimum.add(key);
    return excepted.has(key)
      ? []
      : [
          `${where}: ${pair} has contrast ${ratio.toFixed(2)}:1, below the ${minimum.ratio}:1 that ${minimum.criterion} asks for, and no file of ${contrastFolder} lists ${key}. Change one of them in ${tokensFile}.`,
        ];
  });
}

const violations = pairings.flatMap(measured);

test(
  "in every stylex.create block and condition and in the rules of Typography, in the light and the dark scheme, text and borders meet their contrast against the background, but for a pair an exceptions file lists",
  { tags: ["rule:colour-token-written-light-dark"] },
  () => {
    expect(pairings.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  },
);

const text = 'tokens["--osechi-color-text"]';
const body = 'tokens["--osechi-color-body"]';

function violationsOf(styles: string, part = "", jsx = ""): string[] {
  const source = `const styles = stylex.create({ root: { ${styles} }, part: { ${part} } });\n${jsx}`;
  return pairingsIn("Broken.tsx", parseText(source, ".tsx")).flatMap(measured);
}

test.for([
  [
    "a colour null under a condition is the default's, on that condition's background",
    `color: { default: ${text}, ":hover": null }, backgroundColor: { default: ${body}, ":hover": ${text} }`,
    "styles.root (:hover): color --osechi-color-text on backgroundColor --osechi-color-text",
  ],
  [
    "a colour null by default is not a token",
    `color: { default: null, "[data-x]": ${text} }, backgroundColor: ${body}`,
    "styles.root (default): color is null, which is not a token",
  ],
  [
    "a colour is null under a media query inside a selector",
    `color: { default: ${text}, ":hover": { default: ${body}, "@media (hover: hover)": null } }, backgroundColor: { default: ${body}, ":hover": { default: ${text}, "@media (hover: hover)": ${body} } }`,
    "styles.root (:hover@media (hover: hover)): color is null, which is not a token",
  ],
  [
    "a border colour is null under a media query inside a selector",
    `borderColor: { default: null, ":hover": { default: ${text}, "@media (hover: hover)": null } }`,
    "styles.root (:hover@media (hover: hover)): borderColor is null, which is not a token",
  ],
  [
    "a colour that a selector gives only to a mouse is measured on that selector",
    `color: { default: ${text}, ":hover": { default: null, "@media (hover: hover)": ${body} } }, backgroundColor: ${body}`,
    "styles.root (:hover): color --osechi-color-body on backgroundColor --osechi-color-body",
  ],
  [
    "a colour is read through a variable that reads another, each set under its own condition",
    `"--a": { default: ${text}, ":hover": "var(--b)" }, "--b": { default: ${body}, ":focus": ${text} }, color: "var(--a)", backgroundColor: ${body}`,
    "styles.root (:hover): color --osechi-color-body on backgroundColor --osechi-color-body",
  ],
  [
    "a colour is read through a hovered variable that reads another, which another state changes",
    `"--a": { default: ${text}, ":hover": "var(--b)" }, "--b": { default: ${text}, "[data-x]": ${body} }, color: "var(--a)", backgroundColor: ${body}`,
    "styles.root (:hover[data-x]): color --osechi-color-body on backgroundColor --osechi-color-body",
  ],
  [
    "a border has the colour of its fill, and that colour is too near the page's",
    `borderColor: tokens["--osechi-color-gray-1"], backgroundColor: tokens["--osechi-color-gray-1"]`,
    "styles.root (default): borderColor --osechi-color-gray-1 on the page --osechi-color-body",
  ],
  [
    "a system colour is drawn while the user forces none",
    `borderColor: "GrayText"`,
    'styles.root (default): borderColor is "GrayText", which is not a token',
  ],
  [
    "a colour that is no system colour is drawn over the user's own",
    `borderColor: { default: ${text}, "@media (forced-colors: active)": "red" }`,
    'styles.root (@media (forced-colors: active)): borderColor is "red", which is not a token',
  ],
] as const)("the contrast check fails when %s", ([, styles, message]) => {
  const found = violationsOf(styles);

  expect(found.length).toBeGreaterThan(0);
  expect(found.filter((violation) => !violation.includes(message))).toEqual([]);
});

test("each graphic the contrast check compares with the part under it names that part, and a state the part has", () => {
  const unknown = drawnOverAPart.filter(({ component, name, part, shownIn }) => {
    const file = componentFiles.find((each) => basename(each, ".tsx") === component);
    const blocks = file === undefined ? [] : stylexBlocks(parse(file));
    const root = blocks.find((block) => block.name === "root");
    const under = blocks.find((block) => block.name === part)?.properties.get("backgroundColor");
    return (
      !blocks.some((block) => block.name === name) ||
      !under ||
      !conditionsOf(under, root).includes(shownIn)
    );
  });

  expect(unknown).toEqual([]);
});

test.for(["inherit", "var(--set-by-an-app, inherit)"])(
  "the contrast check reads a colour of %s as the one the part inherits",
  (inherited) => {
    const root = `color: ${text}`;

    expect(violationsOf(root, `color: "${inherited}", backgroundColor: ${body}`)).toEqual([]);
    expect(violationsOf(root, `color: "${inherited}", backgroundColor: ${text}`)).not.toEqual([]);
    expect(violationsOf(`color: "${inherited}", backgroundColor: ${body}`)).toEqual([]);
    expect(violationsOf(`color: "${inherited}", backgroundColor: ${text}`)).not.toEqual([]);
  },
);

test("the contrast check leaves out a system colour that stays while another part of the block changes with a state", () => {
  const forced = "@media (forced-colors: active)";
  const border = `borderColor: { default: ${text}, "${forced}": "CanvasText" }`;
  const background = `backgroundColor: { default: ${body}, '${forced}[data-x]': "Canvas" }`;

  expect(violationsOf(`${border}, ${background}`)).toEqual([]);
});

test("the contrast check leaves out a border colour null by default, which is the browser's", () => {
  expect(violationsOf(`borderColor: { default: null, "[data-x]": ${text} }`)).toEqual([]);
});

test.each([
  ["fixes on the component it draws", `{...part("part")} variant="transparent"`],
  [
    "gives the component it draws, under the consumer's props,",
    `variant="transparent" {...part("part", () => props.closeButtonProps)}`,
  ],
])("a condition on the variant that a part %s holds in every variant of its own", (_, given) => {
  const part = `color: { default: null, '[data-variant="transparent"]': ${text} }, backgroundColor: { default: null, '[data-variant="transparent"]': ${body}, '[data-variant="transparent"]:hover': ${text} }`;
  const jsx = `const drawn = <CloseButton ${given} />;`;
  expect(violationsOf("", part, jsx)).toEqual([
    expect.stringContaining("styles.part (:hover): color --osechi-color-text on"),
    expect.stringContaining("styles.part (:hover): color --osechi-color-text on"),
  ]);
});

test.each(["inherit", "transparent"])(
  "a part whose background is %s is measured on the background the root gives it",
  (shown) => {
    const root = `"--bg": ${body}, backgroundColor: "var(--bg)"`;
    const over = `backgroundColor: "${shown}"`;
    expect(violationsOf(root, `color: ${text}, ${over}`)).toEqual([]);
    expect(violationsOf(`${root}, color: ${text}`, `color: "inherit", ${over}`)).toEqual([]);
    for (const underX of [
      `"--bg": { default: ${body}, "[data-x]": ${text} }, backgroundColor: "var(--bg)"`,
      `backgroundColor: { default: ${body}, "[data-x]": ${text} }`,
    ]) {
      expect(violationsOf(underX, `color: ${text}, ${over}`)).toContainEqual(
        expect.stringContaining("styles.part ([data-x]): color --osechi-color-text on"),
      );
    }
    expect(violationsOf(`backgroundColor: ${text}`, `color: ${text}, ${over}`)).toEqual([
      expect.stringContaining("styles.part (default): color --osechi-color-text on"),
      expect.stringContaining("styles.part (default): color --osechi-color-text on"),
    ]);
  },
);

test("a pseudo-element that inherits the border and the background of its part is measured with the part's", () => {
  const copy = `"::before": { borderColor: "inherit", backgroundColor: "inherit" }`;
  const ofThePart = (border: string) =>
    violationsOf("", `borderColor: ${border}, backgroundColor: ${body}, ${copy}`);

  expect(ofThePart(text)).toEqual([]);
  expect(ofThePart(body)).toContainEqual(expect.stringContaining("styles.part::before (default)"));
});

test("a part's own background under a condition wins over the root's under another", () => {
  const root = `backgroundColor: { default: ${body}, "[data-x]": ${body} }`;
  const part = `color: { default: ${text}, "[data-x]:hover": ${text} }, backgroundColor: { default: "inherit", ":hover": ${text} }`;
  expect(violationsOf(root, part)).toContainEqual(
    expect.stringContaining("styles.part ([data-x]:hover): color --osechi-color-text on"),
  );
});

test("the end-to-end tests, which read the exceptions files from the disk, give axe the rule that every other test gives it", () => {
  expect(ruleReadFromDisk).toEqual(colorContrastRule);
});

test("axe compares an element with the exceptions of a class only when the element has that class", () => {
  const exceptions = (
    ["[data-dark] .a[data-x]", ".b > .a:not(.c .d)", "cite", ".b.c"] as const
  ).map((drawnIn) => ({
    foreground: "red",
    background: "white",
    scheme: "light" as const,
    kind: "text" as const,
    drawnIn,
  }));

  expect(colorContrastRuleOf([{ exceptions, labels: ["l", "m"] }]).selector).toBe(
    "*:not(:is(.a:is([data-dark] .a[data-x], .b > .a:not(.c .d)), cite, .b:is(.b.c)), :is(.a:is([data-dark] .a[data-x], .b > .a:not(.c .d)), cite, .b:is(.b.c)) > bdi, :is(.a:is([data-dark] .a[data-x], .b > .a:not(.c .d)), cite, .b:is(.b.c)) :is(.l, .m))",
  );
});

test("an exceptions file excuses only what its own component or a part of it draws, and only the file of the palettes excuses a whole variant", () => {
  const componentIn = new RegExp(
    `\\.${stableClassPrefix}(?:([A-Z]\\w*)|internal-([a-z]+(?:-[a-z]+)*))-`,
    "g",
  );
  const inPascalCase = (module: string) =>
    module.replace(/(?:^|-)([a-z])/g, (_, first: string) => first.toUpperCase());
  const strangers = partContrasts.flatMap(([file, part]) => {
    const { exceptions = [], drawnOverAPart = [] } = part;
    const classes = [
      part.labels,
      part.labelsWhenFilled,
      part.labelsUnder?.labels,
      part.inactiveText,
    ].flatMap((each) => each ?? []);
    const drawings = [
      ...exceptions.map(({ drawnIn }) => drawnIn),
      ...classes.map((each) => (each.startsWith(".") ? each : `.${each}`)),
      ...drawnOverAPart.map(({ component, name }) => `.${stableClass(component, name)}`),
    ];
    return drawings.flatMap((drawnIn) => {
      const drawnBy = new Set(
        [...drawnIn.matchAll(componentIn)].map(
          ([, component, internalModule]) => component ?? inPascalCase(internalModule ?? ""),
        ),
      );
      const owner = basename(file, ".ts");
      const isItsOwn =
        owner === "Palettes"
          ? drawnBy.size === 0
          : drawnBy.size > 0 && [...drawnBy].every((component) => component.startsWith(owner));
      return isItsOwn ? [] : [`${file}: ${drawnIn}`];
    });
  });

  expect(strangers).toEqual([]);
});

test(
  "every pair an exceptions file lists is drawn by a component and still falls below its minimum, so no list can hold a pair that passes",
  { tags: ["rule:contrastexceptions-tests-support"] },
  () => {
    expect(contrastExceptions.length).toBeGreaterThan(0);
    expect(
      [...excepted]
        .filter((key) => !belowItsMinimum.has(key))
        .map(
          (key) =>
            `${key} is listed in ${contrastFolder}, but no component draws it below its minimum any more. Take it off its file.`,
        ),
    ).toEqual([]);
  },
);
