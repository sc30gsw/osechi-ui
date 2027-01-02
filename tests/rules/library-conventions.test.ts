import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import { builtComponents, compiledClassesOf } from "#/packages/core/tests/built-library.ts";
import { followedByIn } from "#/packages/core/tests/followed-by.ts";
import { libraryAnalysisTimeout } from "#/tests/support/every-component.ts";
import {
  componentsIn,
  type LibraryComponent,
  nodesHoldingDefaults,
  defaultsGivenIn,
  isWithDefaults,
  librarySourcesOf,
  openLibraryProgram,
  sharedDefaults,
} from "#/scripts/component-props.ts";
import { withSharedLook } from "#/packages/core/src/shared-look.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { drawingModules } from "#/tests/support/drawing-modules.ts";
import { sharedLookCall } from "#/tests/support/shared-look-call.ts";
import { fileNamedBy } from "#/scripts/subpath.ts";
import {
  calledDeclaration,
  declarationsOf,
  declarationsOfSymbol,
  descendants,
  literalTypeAt,
  exportsOf,
  fileOf,
  findAncestor,
  firstLine,
  isInTypePosition,
  isValueReference,
  memberDeclarations,
  memberRead,
  openProgram,
  parseText,
  staticPropertyName,
  type Program,
  symbolOf,
  ts,
  unwrapped,
  virtualFile,
} from "#/scripts/syntax.ts";
import {
  authoringEntry,
  type Component,
  components,
  definedVariablesOf,
  isConst,
  libraries,
  librarySourceFiles,
  librarySources,
  libraryStyleModule,
  lineOf,
  mayName,
  partsHelper,
  partsHelperFile,
  partsModule,
  relativePath,
  seams,
  stylesVariable,
  typedSource,
  variablesDefiner,
  variablesFileOf,
} from "#/tests/support/library-sources.ts";

const stylesFactory = "stylex.create";
const containerPart = "container";
const variablesOption = "variables";
const keepOption = "keep";
const rootVariablesHelper = "rootVariablesOf";
const resolverModule = "packages/core/src/vars-resolver.ts";
const colorPropsType = "ColorProps";
const colorPropsFile = "packages/core/src/colors.ts";
const colorOption = "color";
const rootBinding = "root";
const partBinding = "part";
const stylesApiTypeArgument = `typeof ${stylesVariable}`;
const childrenProp = "children";
const intrinsicElement = /^[a-z][a-z0-9-]*$/;
const elementPropsType = "ElementProps";
const polymorphicPropsType = "PolymorphicProps";
const behaviourType = "Behaviour";
const behaviourBinder = "bind";

type JsxTag = ts.JsxOpeningElement | ts.JsxSelfClosingElement;

function isTheBinder(member: ts.Node | undefined): boolean {
  return (
    member !== undefined &&
    seams.includes(relativePath(fileOf(member))) &&
    ts.isPropertySignatureDeclaration(member) &&
    member.name.getText() === behaviourBinder &&
    findAncestor(member, ts.isTypeAliasDeclaration)?.name.text === behaviourType
  );
}

function bindsABehaviour(call: ts.CallExpression): boolean {
  return isTheBinder(calledDeclaration(librarySources, call)?.parent);
}

function behaviourBindings(node: ts.Node): ts.CallExpression[] {
  return descendants(node).filter(
    (found): found is ts.CallExpression => ts.isCallExpression(found) && bindsABehaviour(found),
  );
}

function referencesToTheBinder(node: ts.Node): ts.Node[] {
  return descendants(node).filter((found) =>
    memberDeclarations(librarySources, found, mayName([behaviourBinder])).some(isTheBinder),
  );
}

function exportedNames(source: ts.SourceFile): string[] {
  const { functions, types, others } = exportsOf(source);
  return [...functions, ...types, ...others];
}

function callsOf(node: ts.Node, callee: string): ts.CallExpression[] {
  return descendants(node).filter(
    (found): found is ts.CallExpression =>
      ts.isCallExpression(found) && found.expression.getText() === callee,
  );
}

function takesItsVariables(argument: ts.Expression, name: string, fn: ts.Node): boolean {
  const ownVariables = join(dirname(fileOf(fn)), variablesFileOf(name));
  if (!existsSync(ownVariables)) return ts.isStringLiteral(argument) && argument.text === name;
  const declaration = symbolOf(librarySources, argument)?.declarations?.[0]?.resolve();
  return (
    declaration !== undefined &&
    fileOf(declaration) === ownVariables &&
    definedVariablesOf(declaration) === name
  );
}

function variableNamed(node: ts.Node, name: string): ts.VariableDeclaration | undefined {
  return descendants(node).find(
    (found): found is ts.VariableDeclaration =>
      ts.isVariableDeclaration(found) && ts.isIdentifier(found.name) && found.name.text === name,
  );
}

function tagOf(node: ts.Node): JsxTag | undefined {
  if (ts.isJsxElement(node)) return node.openingElement;
  return ts.isJsxSelfClosingElement(node) ? node : undefined;
}

function rendered(children: readonly ts.JsxChild[]): ts.JsxChild[] {
  return children.filter((child) => !ts.isJsxText(child) || child.text.trim() !== "");
}

function isStyleElement(node: ts.Node): boolean {
  const tag = tagOf(ts.isParenthesizedExpression(node) ? unwrapped(node) : node);
  const declaration = tag && symbolOf(librarySources, tag.tagName)?.declarations?.[0]?.resolve();
  return declaration !== undefined && relativePath(fileOf(declaration)) === libraryStyleModule;
}

function isShowOfRules(child: ts.JsxChild): boolean {
  if (!ts.isJsxElement(child) || child.openingElement.tagName.getText() !== "Show") return false;
  const [only, ...others] = rendered(child.children);
  if (only === undefined || others.length > 0) return false;
  if (isStyleElement(only)) return true;
  const shown = ts.isJsxExpression(only) ? only.expression : undefined;
  return shown !== undefined && ts.isArrowFunction(shown) && isStyleElement(shown.body);
}

function partShownBy(child: ts.JsxChild): string | undefined {
  if (!ts.isJsxElement(child) || child.openingElement.tagName.getText() !== "Show")
    return undefined;
  if (hasFallback(child.openingElement)) return undefined;
  const [only, ...others] = rendered(child.children);
  const tag = only && tagOf(only);
  if (tag === undefined || others.length > 0) return undefined;
  const spread = tag.attributes.properties.find(ts.isJsxSpreadAttribute)?.expression;
  if (!spread || !ts.isCallExpression(spread) || spread.expression.getText() !== partBinding) {
    return undefined;
  }
  const [part] = spread.arguments;
  return part && ts.isStringLiteral(part) ? part.text : undefined;
}

function besideProblems(tag: JsxTag, followedBy: string | undefined): string[] {
  const element = ts.isJsxOpeningElement(tag) ? tag.parent : tag;
  const holder = element.parent;
  if (!ts.isJsxFragment(holder) && !ts.isJsxElement(holder)) return [];
  const children = rendered(holder.children);
  const at = children.findIndex((child) => child === element);
  const before = children.slice(0, at);
  const after = children.slice(at + 1);
  const isAlone = before.length <= 1 && before.every(isShowOfRules) && after.length === 0;
  const isBeforeItsPanel =
    followedBy !== undefined &&
    before.length === 0 &&
    after.length === 1 &&
    partShownBy(after[0]) === followedBy;
  return isAlone || isBeforeItsPanel
    ? []
    : [
        `render nothing beside <${tag.tagName.getText()}> but, before it, one <Show> whose child is a LibraryStyle of its rules, or, after it, one <Show> with no fallback whose child is ${followedBy === undefined ? "a part of the component that the followedBy of its fixture names" : `the part "${followedBy}" that the followedBy of its fixture names`}.`,
      ];
}

function rootOfFragment(fragment: ts.JsxFragment): JsxTag[] {
  const drawn = rendered(fragment.children);
  const [first, follower, ...others] = drawn;
  const leading = first && tagOf(first);
  if (leading && follower && others.length === 0 && partShownBy(follower)) return [leading];
  const root = tagOf(drawn.at(-1) ?? fragment);
  return root && intrinsicElement.test(root.tagName.getText()) ? [root] : [];
}

const placements = [
  "AroundAField",
  "InSlot",
  "InTheGrid",
  "OptionalPortal",
  "Panel",
  "PlacedInEmptyState",
  "PlacedInPersona",
  "PlacedInSplitter",
  "Show",
  "WithCountries",
  "WithOptions",
];

const rendersBesideTheRoot: readonly { tag: string; reason: string }[] = [
  {
    tag: "TreeMoveTexts",
    reason:
      "a screen reader needs the instructions and the announcements of a move outside the tree, whose children may only be nodes",
  },
];

function hasFallback({ attributes }: JsxTag): boolean {
  return attributes.properties.some(
    (given) => ts.isJsxAttribute(given) && given.name.getText() === "fallback",
  );
}

const anchoredLayer = "Popover";

function drawnByACallback(child: ts.JsxChild): ts.Node | undefined {
  const drawn = ts.isJsxExpression(child) ? child.expression : undefined;
  if (drawn === undefined || !ts.isArrowFunction(drawn)) return undefined;
  return ts.isParenthesizedExpression(drawn.body) ? unwrapped(drawn.body) : drawn.body;
}

function drawnInTheTarget(children: readonly ts.JsxChild[]): ts.Node | undefined {
  const [target] = rendered(children)
    .filter(ts.isJsxElement)
    .filter((child) => child.openingElement.tagName.getText() === `${anchoredLayer}.Target`);
  const [draws, ...others] = target === undefined ? [] : rendered(target.children);
  return draws === undefined || others.length > 0 ? undefined : drawnByACallback(draws);
}

const targetCall = "target()";

function besideItsTarget(fragment: ts.JsxFragment): ts.Node | undefined {
  const [first, placed, ...others] = rendered(fragment.children);
  const isTheTarget =
    first !== undefined && ts.isJsxExpression(first) && first.expression?.getText() === targetCall;
  return isTheTarget && others.length === 0 ? placed : undefined;
}

function inItsPlacement(returned: ts.Node): ts.Node {
  if (ts.isJsxFragment(returned)) {
    const placed = besideItsTarget(returned);
    return placed === undefined ? returned : inItsPlacement(placed);
  }
  if (!ts.isJsxElement(returned)) return returned;
  const tag = returned.openingElement.tagName.getText();
  if (tag === anchoredLayer) return drawnInTheTarget(returned.children) ?? returned;
  if (!placements.includes(tag) && !rendersBesideTheRoot.some((found) => found.tag === tag)) {
    return returned;
  }
  if (hasFallback(returned.openingElement)) return returned;
  const [only, ...others] = rendered(returned.children);
  return only === undefined || others.length > 0
    ? returned
    : inItsPlacement(drawnByACallback(only) ?? only);
}

function isInACallbackOfJsx(returned: ts.Node): boolean {
  const drawing = returned.parent.parent;
  if (!ts.isArrowFunction(drawing) || !ts.isJsxExpression(drawing.parent)) return false;
  if (ts.isJsxAttribute(drawing.parent.parent)) return true;
  const owner = tagOf(drawing.parent.parent);
  return owner?.tagName.getText() === "For";
}

function returnedRoots(fn: ts.FunctionDeclaration): JsxTag[] {
  return descendants(fn).flatMap((node): JsxTag[] => {
    if (!ts.isReturnStatement(node) || !node.expression) return [];
    const returned = unwrapped(node.expression);
    const placed = inItsPlacement(returned);
    if (ts.isJsxFragment(placed)) return rootOfFragment(placed);
    const tag = tagOf(placed);
    const isAnotherPart = isInACallbackOfJsx(node) && tag !== undefined && !takesTheRoot(tag);
    return tag && !isAnotherPart ? [tag] : [];
  });
}

function jsxTags(fn: ts.FunctionDeclaration): JsxTag[] {
  return descendants(fn).filter(
    (node): node is JsxTag => ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node),
  );
}

function spreadsOn(tag: JsxTag): string[] {
  return tag.attributes.properties.flatMap((property) =>
    ts.isJsxSpreadAttribute(property) ? [property.expression.getText()] : [],
  );
}

const rootComponents: ReadonlyMap<string, string> = new Map([
  ["Code", "CodeRoot"],
  ["DatePicker", "PickerRoot"],
  ["EmptyStateTitle", "TitleRoot"],
  ["DatePickerInput", "PickerInputRoot"],
  ["MonthPickerInput", "PickerInputRoot"],
  ["QuarterPickerInput", "PickerInputRoot"],
  ["WeekPickerInput", "PickerInputRoot"],
  ["YearPickerInput", "PickerInputRoot"],
  ["List", "ListRoot"],
  ["TableScrollContainer", "TableScroller"],
  ["Loader", "LoaderRoot"],
  ["MultiSelect", "PillsControl"],
  ["TagsInput", "PillsControl"],
  ["MonthPicker", "PickerRoot"],
  ["StatIcon", "StatIconRoot"],
  ["QuarterPicker", "PickerRoot"],
  ["WeekPicker", "PickerRoot"],
  ["Title", "TitleRoot"],
  ["YearPicker", "PickerRoot"],
]);

function takesTheRoot(tag: JsxTag): boolean {
  return [...rootComponents.values()].includes(tag.tagName.getText())
    ? tag.attributes.properties.some((given) => given.getText() === `root={${rootBinding}}`)
    : spreadsOn(tag).includes(rootBinding);
}

const dynamicRootSource = "props.renderRoot ?? props.component";
const spanShorthand = "span";

function rootWithSpanShorthand(element: string): string {
  return `${dynamicRootSource} ?? (props.${spanShorthand} ? "${spanShorthand}" : "${element}")`;
}

function dynamicChoice(initializer: ts.Expression | undefined): ts.Node | undefined {
  if (!initializer || !ts.isCallExpression(initializer)) return undefined;
  const [factory, ...others] = initializer.arguments;
  if (initializer.expression.getText() !== "dynamic" || !factory || others.length > 0) {
    return undefined;
  }
  return ts.isArrowFunction(factory) && factory.parameters.length === 0 ? factory.body : undefined;
}

function isDynamicRoot(
  initializer: ts.Expression | undefined,
  source: string = dynamicRootSource,
): boolean {
  return dynamicChoice(initializer)?.getText() === source;
}

function rendersByAFlag(
  initializer: ts.Expression | undefined,
  element: string | undefined,
): boolean {
  const body = dynamicChoice(initializer);
  if (body === undefined || !ts.isExpression(body)) return false;
  const chosen = unwrapped(body);
  return (
    ts.isConditionalExpression(chosen) &&
    /^props\.\w+$/.test(chosen.condition.getText()) &&
    ts.isStringLiteral(chosen.whenTrue) &&
    ts.isStringLiteral(chosen.whenFalse) &&
    chosen.whenFalse.text === element
  );
}

const flaggedRoot = 'dynamic(() => (props.static ? "div" : "button"))';
const componentRoot = `dynamic(() => ${dynamicRootSource})`;

test.each([
  ["another element behind a flag", flaggedRoot, true, false],
  ["the element the consumer names", componentRoot, false, true],
  [
    "the named element behind the flag",
    'dynamic(() => (props.static ? "button" : "div"))',
    false,
    false,
  ],
  ["a flag that is no prop", flaggedRoot.replace("props.static", "isStatic()"), false, false],
  ["a component behind a flag", flaggedRoot.replace('"div"', "Box"), false, false],
  ["a block body", 'dynamic(() => { return props.static ? "div" : "button"; })', false, false],
  ["a flagged choice from a parameter", flaggedRoot.replace("()", "(props)"), false, false],
  ["a consumer's element from a parameter", componentRoot.replace("()", "(props)"), false, false],
  ["a flagged choice with a second argument", flaggedRoot.replace(/\)$/, ", 1)"), false, false],
  [
    "a consumer's element with a second argument",
    componentRoot.replace(/\)$/, ", 1)"),
    false,
    false,
  ],
  [
    "a flagged choice through another function",
    flaggedRoot.replace("dynamic", "lazy"),
    false,
    false,
  ],
  [
    "a consumer's element through another function",
    componentRoot.replace("dynamic", "lazy"),
    false,
    false,
  ],
  ["no call", '"button"', false, false],
])(
  "a root that renders %s is judged as the root rule says",
  (_, written, byAFlag, byTheConsumer) => {
    const root = variableNamed(parseText(`const Root = ${written};`, ".tsx"), "Root")?.initializer;

    expect(root).toBeDefined();
    expect(rendersByAFlag(root, "button")).toBe(byAFlag);
    expect(isDynamicRoot(root)).toBe(byTheConsumer);
  },
);

type PropsShape = {
  kind: string;
  element: string | undefined;
  stylesApi: ts.TypeNode | undefined;
  ownProps: ts.TypeNode | undefined;
  alias: ts.TypeAliasDeclaration;
};

function importedFromParts(source: ts.SourceFile, name: string): boolean {
  const partsFile = join(dirname(source.fileName), partsModule);
  return source.statements.some((statement) => {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      (statement.moduleSpecifier.text !== authoringEntry &&
        fileNamedBy(source.fileName, statement.moduleSpecifier.text) !== partsFile)
    ) {
      return false;
    }
    const bindings = statement.importClause?.namedBindings;
    return (
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some(
        (element) =>
          element.name.text === name && (element.propertyName ?? element.name).text === name,
      )
    );
  });
}

function propsShapeOf(alias: ts.TypeAliasDeclaration | undefined): PropsShape | undefined {
  const type = alias?.type;
  if (!alias || !type || !ts.isTypeReferenceNode(type)) return undefined;
  const kind = type.typeName.getText();
  if (kind !== elementPropsType && kind !== polymorphicPropsType) return undefined;
  if (!importedFromParts(alias.getSourceFile(), kind)) return undefined;
  const [target, stylesApi, ownProps] = type.typeArguments ?? [];
  const element =
    kind === elementPropsType
      ? target && ts.isLiteralTypeNode(target) && ts.isStringLiteral(target.literal)
        ? target.literal.text
        : undefined
      : undefined;
  return { kind, element, stylesApi, ownProps, alias };
}

type OwnPropNames = { names: string[]; unread: string[] };

function isColorProps(member: ts.TypeNode): boolean {
  if (!ts.isTypeReferenceNode(member)) return false;
  const declaration = symbolOf(librarySources, member.typeName)?.declarations?.[0]?.resolve();
  return (
    declaration !== undefined &&
    ts.isTypeAliasDeclaration(declaration) &&
    declaration.name.text === colorPropsType &&
    relativePath(fileOf(declaration)) === colorPropsFile
  );
}

const libraryFiles = new Set(librarySourceFiles);

type Given = ReadonlyMap<string, { readonly type: ts.TypeNode; readonly given: Given }>;

type ReadType = { readonly members: readonly ts.TypeElement[]; readonly rest: ts.TypeNode[] };

function readAlias(type: ts.TypeReferenceNode, outer: Given): ReadType | undefined {
  if (isColorProps(type)) return undefined;
  const declaration = symbolOf(librarySources, type.typeName)?.declarations?.[0]?.resolve();
  if (
    declaration === undefined ||
    !ts.isTypeAliasDeclaration(declaration) ||
    !libraryFiles.has(fileOf(declaration))
  ) {
    return undefined;
  }
  const given = new Map(
    (declaration.typeParameters ?? []).flatMap((parameter, at) => {
      const argument = type.typeArguments?.[at] ?? parameter.defaultType;
      return argument ? [[parameter.name.text, { type: argument, given: outer }]] : [];
    }),
  );
  return readType(declaration.type, given);
}

function readOmit(type: ts.TypeReferenceNode, given: Given): ReadType | undefined {
  const [from, keys] = type.typeArguments ?? [];
  if (from === undefined || keys === undefined) return undefined;
  const names = (ts.isUnionTypeNode(keys) ? keys.types : [keys]).map((key) =>
    ts.isLiteralTypeNode(key) && ts.isStringLiteral(key.literal) ? key.literal.text : undefined,
  );
  if (names.includes(undefined)) return undefined;
  const { members, rest } = readType(from, given);
  return {
    members: members.filter((member) => {
      const name = staticPropertyName(member);
      return name === undefined || !names.includes(name);
    }),
    rest,
  };
}

function readType(type: ts.TypeNode, given: Given = new Map()): ReadType {
  if (ts.isTypeReferenceNode(type)) {
    const name = type.typeName.getText();
    const parameter = given.get(name);
    if (parameter) return readType(parameter.type, parameter.given);
    const read = name === "Omit" ? readOmit(type, given) : readAlias(type, given);
    return read?.rest.length === 0 ? read : { members: [], rest: [type] };
  }
  if (ts.isParenthesizedTypeNode(type)) return readType(type.type, given);
  if (ts.isIntersectionTypeNode(type) || ts.isUnionTypeNode(type)) {
    const parts = type.types.map((part) => readType(part, given));
    return {
      members: parts.flatMap(({ members }) => members),
      rest: parts.flatMap(({ rest }) => rest),
    };
  }
  return ts.isTypeLiteralNode(type)
    ? { members: type.members, rest: [] }
    : { members: [], rest: [type] };
}

const isRefused = (member: ts.Node) => /\?: never;?$/.test(member.getText());

function ownPropNames(ownProps: ts.TypeNode | undefined): OwnPropNames {
  const { members: read, rest } = ownProps ? readType(ownProps) : { members: [], rest: [] };
  const members = read.filter((member) => !isRefused(member));
  return {
    names: [...new Set(members.flatMap((member) => staticPropertyName(member) ?? []))],
    unread: [
      ...rest.filter((type) => !isColorProps(type)),
      ...members.filter((member) => staticPropertyName(member) === undefined),
    ].map((node) => node.getText()),
  };
}

function objectBehind(expression: ts.Expression): ts.ObjectLiteralExpression | undefined {
  if (ts.isObjectLiteralExpression(expression)) return expression;
  if (ts.isPropertyAccessExpression(expression)) {
    const option = optionOf(expression.expression, expression.name.text);
    return option && objectBehind(option);
  }
  if (ts.isCallExpression(expression) && expression.expression.getText() === rootVariablesHelper) {
    const given = expression.arguments.at(-1);
    return given && objectBehind(given);
  }
  if (!ts.isIdentifier(expression)) return undefined;
  const declaration = symbolOf(librarySources, expression)?.declarations?.[0]?.resolve();
  return declaration !== undefined &&
    ts.isVariableDeclaration(declaration) &&
    declaration.initializer !== undefined
    ? objectBehind(declaration.initializer)
    : undefined;
}

function propertiesOf(object: ts.ObjectLiteralExpression): ts.ObjectLiteralElementLike[] {
  const written = object.properties.flatMap((property) => {
    const spread = ts.isSpreadAssignment(property) ? objectBehind(property.expression) : undefined;
    return spread === undefined ? [property] : propertiesOf(spread);
  });
  const nameOf = (property: ts.ObjectLiteralElementLike) =>
    staticPropertyName(property) ?? property;
  return [...new Map(written.map((property) => [nameOf(property), property])).values()];
}

function optionOf(argument: ts.Expression | undefined, name: string): ts.Expression | undefined {
  const object = argument && objectBehind(argument);
  const option =
    object && propertiesOf(object).find((property) => staticPropertyName(property) === name);
  return option && ts.isPropertyAssignment(option) ? option.initializer : undefined;
}

function propsKeptBy(argument: ts.Expression): string[] {
  const given = optionOf(argument, variablesOption);
  const variables = given && objectBehind(given);
  const kept = optionOf(argument, keepOption);
  return [
    ...(variables ? propertiesOf(variables) : []).flatMap((property) =>
      ts.isPropertyAssignment(property) && ts.isStringLiteral(property.initializer)
        ? [property.initializer.text]
        : [],
    ),
    ...(kept ? keysNamedBy(kept) : []),
  ];
}

function keysNamedBy(expression: ts.Expression): string[] {
  if (ts.isStringLiteral(expression)) return [expression.text];
  if (ts.isArrayLiteralExpression(expression)) {
    return expression.elements.flatMap((element) =>
      keysNamedBy(ts.isSpreadElement(element) ? element.expression : element),
    );
  }
  if (ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression)) {
    return keysNamedBy(expression.expression);
  }
  if (ts.isCallExpression(expression)) {
    const [keys] = expression.arguments;
    return keys === undefined ? [] : keysNamedBy(keys);
  }
  if (!ts.isIdentifier(expression)) return [];
  const declaration = symbolOf(librarySources, expression)?.declarations?.[0]?.resolve();
  return declaration !== undefined &&
    ts.isVariableDeclaration(declaration) &&
    declaration.initializer !== undefined &&
    libraryFiles.has(fileOf(declaration))
    ? keysNamedBy(declaration.initializer)
    : [];
}

function keptOffRootProblems(
  name: string,
  fn: ts.FunctionDeclaration,
  call: ts.CallExpression,
  shape: PropsShape,
): string[] {
  const kept = call.arguments.slice(3).flatMap(propsKeptBy);
  const readsChildren = descendants(fn).some(
    (node) => ts.isPropertyAccessExpression(node) && node.getText() === `props.${childrenProp}`,
  );
  const { names, unread } = ownPropNames(shape.ownProps);
  const handledByTheComponent = wrapsALibraryComponent(call)
    ? []
    : [...names, ...(readsChildren ? [childrenProp] : [])];
  return [
    ...unread.map(
      (member) =>
        `write ${member} in the own props of ${name}Props as an inline type literal, such as { label: string }, so this check reads each key it declares and requires it off the root. Only ${colorPropsType}, whose members the ${colorOption} option that ${partsHelper} requires for them by type keeps off the root, may stand on its own. A type alias the library declares for a type literal, or for an intersection or union of them, reads as what it aliases, and an Omit of named keys from one reads as the rest.`,
    ),
    ...handledByTheComponent
      .filter((prop) => !kept.includes(prop))
      .map(
        (prop) =>
          `name "${prop}" in the ${keepOption} option of ${partsHelper}, so it stays off the root: ${prop === childrenProp ? `${name} renders props.${childrenProp} itself` : `${name}Props declares it in its own props type`}.`,
      ),
  ];
}

function polymorphicDefault(
  declaration: ts.FunctionDeclaration | ts.TypeAliasDeclaration,
): string | undefined {
  const [parameter] = declaration.typeParameters ?? [];
  const fallback = parameter?.defaultType;
  return fallback && ts.isLiteralTypeNode(fallback) && ts.isStringLiteral(fallback.literal)
    ? fallback.literal.text
    : undefined;
}

function signatureOf(fn: ts.FunctionDeclaration): string {
  const [parameter] = fn.parameters;
  return [
    fn.typeParameters?.map((type) => type.getText()).join(", ") ?? "",
    parameter?.type?.getText() ?? "",
    fn.type?.getText() ?? "",
  ].join(" | ");
}

function overloadProblems(
  name: string,
  implementation: ts.FunctionDeclaration,
  overloads: ts.FunctionDeclaration[],
  shape: PropsShape,
): string[] {
  const propsType = `${name}Props`;
  if (shape.kind !== polymorphicPropsType) {
    return overloads.length === 0
      ? []
      : [`declare ${name} once, with no overload: its props type names one element.`];
  }
  const [generic] = overloads;
  const element = polymorphicDefault(generic ?? implementation) ?? "<element>";
  const genericSignature = `T extends ValidComponent = "${element}" | ${propsType}<T> | JSX.Element`;
  const byDefault = ` | ${propsType} | JSX.Element`;
  return overloads.map(signatureOf).join("\n") === [genericSignature, byDefault].join("\n") &&
    polymorphicDefault(shape.alias) === element
    ? []
    : [
        `type ${propsType} as \`${propsType}<T extends ValidComponent = "${element}">\`, and declare \`export function ${name}<T extends ValidComponent = "${element}">(props: ${propsType}<T>): JSX.Element;\` and then \`export function ${name}(props: ${propsType}): JSX.Element;\` before the implementation, so ComponentProps<typeof ${name}> reads the props of a <${element}> instead of any.`,
      ];
}

const controlOption = "control";

function partNamedBy(call: ts.CallExpression, name: string): string | undefined {
  const option = optionOf(call.arguments[3], name);
  return option !== undefined && ts.isStringLiteral(option) ? option.text : undefined;
}

function wrapsALibraryComponent(call: ts.CallExpression): boolean {
  return optionOf(call.arguments[3], "wraps") !== undefined;
}

function isLibraryComponent(tag: string): boolean {
  return builtComponents.includes(tag.replace(".", ""));
}

function drawsAPart(tag: JsxTag, spread: ts.Node): boolean {
  const name = tag.tagName.getText();
  const file = components.find((component) => component.name === name)?.file;
  const declared = declarationsOfSymbol(symbolOf(librarySources, tag.tagName));
  const isTheLibrarys = declared.some((declaration) => fileOf(declaration) === file);
  return (
    isLibraryComponent(name) &&
    isTheLibrarys &&
    tag.attributes.properties.filter(ts.isJsxSpreadAttribute).every((found) => found === spread)
  );
}

function targetOf(fn: ts.FunctionDeclaration, root: JsxTag, call: ts.CallExpression) {
  const control = partNamedBy(call, controlOption);
  if (control === undefined) return root;
  const written = `${partBinding}("${control}")`;
  const spreads = descendants(fn)
    .filter(ts.isCallExpression)
    .filter((found) => found.getText() === written)
    .map((found) => placementOf(fn, found).spread);
  return (
    jsxTags(fn).find((tag) => spreads.some((spread) => spread?.parent.parent === tag)) ??
    `spread {...${written}} on the control element.`
  );
}

function rootProblems(
  name: string,
  fn: ts.FunctionDeclaration,
  shape: PropsShape,
  call: ts.CallExpression,
): string[] {
  const rootSpreads = jsxTags(fn).filter(takesTheRoot);
  const wrapped = builtComponents.includes(name) && containerPart in compiledClassesOf(name);
  const roots = wrapped ? rootSpreads : returnedRoots(fn);
  const [root] = roots;
  const problems: string[] = [];
  if (roots.length !== 1) {
    return [
      wrapped
        ? `spread {...${rootBinding}} from ${partsHelper} on one element. Where it renders it, inside its ${containerPart} part or not, the component contract checks from the markup.`
        : `return one root element, and spread {...${rootBinding}} from ${partsHelper} on it.`,
    ];
  }
  if (rootSpreads.length !== 1 || rootSpreads[0] !== root) {
    problems.push(
      `spread {...${rootBinding}} once, on the returned root element, so it takes the consumer's attributes, the style props and its class and style.`,
    );
  }
  const containers = jsxTags(fn).filter((found) =>
    spreadsOn(found).includes(`${partBinding}("${containerPart}")`),
  );
  const followedBy = followedByIn(name);
  problems.push(...[root, ...containers].flatMap((tag) => besideProblems(tag, followedBy)));
  return [...problems, ...targetProblems(name, fn, shape, call, root)];
}

function forwardedPartProblems(fn: ts.FunctionDeclaration, forwards: string): string[] {
  const spread = `${partBinding}("${forwards}")`;
  const at = jsxTags(fn).find((found) => spreadsOn(found).includes(spread));
  const tag = at?.tagName.getText() ?? "nothing";
  return at !== undefined && isLibraryComponent(tag)
    ? []
    : [
        `spread {...${spread}}, the part the forwards option of ${partsHelper} names, on the library component that renders it, not on <${tag}>.`,
      ];
}

function takesSpanShorthand(ownProps: ts.TypeNode | undefined): boolean {
  return (ownProps ? readType(ownProps).members : []).some(
    (member) =>
      staticPropertyName(member) === spanShorthand &&
      ts.isPropertySignatureDeclaration(member) &&
      member.type?.kind === ts.SyntaxKind.BooleanKeyword,
  );
}

function polymorphicRootProblems(
  fn: ts.FunctionDeclaration,
  ownProps: ts.TypeNode | undefined,
  tag: string,
): string[] {
  const element = polymorphicDefault(fn) ?? "<element>";
  const initializer = variableNamed(fn, tag)?.initializer;
  if (takesSpanShorthand(ownProps)) {
    const source = rootWithSpanShorthand(element);
    return isDynamicRoot(initializer, source)
      ? []
      : [
          `render the root as \`const ${tag} = dynamic(() => ${source})\`, the dynamic() of @solidjs/web, and give \`component\` no default: a default would hide whether the caller or the theme gave one, which wins over ${spanShorthand}.`,
        ];
  }
  return isDynamicRoot(initializer)
    ? []
    : [
        `render the root as \`const ${tag} = dynamic(() => ${dynamicRootSource})\`, the dynamic() of @solidjs/web, with \`component: "${element}"\`, the element the type parameter defaults to, in \`const defaults = defaultsOf<Props>(name)({ ... })\`, name being the component's export name or its variables, merged into the props with withDefaults.`,
      ];
}

function returnedTagProblems(
  name: string,
  element: string | undefined,
  tag: string,
  chosen?: ts.Expression,
): string[] {
  const rootComponent = rootComponents.get(name);
  const expected = rootComponent ?? element;
  const reason =
    rootComponent === undefined
      ? `the element ${elementPropsType} names`
      : `the component that draws the root of ${name}`;
  return tag === expected || rendersByAFlag(chosen, expected)
    ? []
    : [`return <${expected ?? "element"}> as the root, not <${tag}>: ${reason}.`];
}

function targetProblems(
  name: string,
  fn: ts.FunctionDeclaration,
  shape: PropsShape,
  call: ts.CallExpression,
  root: JsxTag,
): string[] {
  const forwards = partNamedBy(call, "forwards");
  if (forwards !== undefined) return forwardedPartProblems(fn, forwards);
  const target = targetOf(fn, root, call);
  if (typeof target === "string") return [target];
  const tag = target.tagName.getText();
  if (wrapsALibraryComponent(call) && !rootComponents.has(name)) {
    return isLibraryComponent(tag)
      ? []
      : [
          `render a library component as the root of a ${partsHelper} call that wraps one, not <${tag}>: the wraps option passes its parts' classes and styles to that component.`,
        ];
  }
  if (shape.kind === polymorphicPropsType) return polymorphicRootProblems(fn, shape.ownProps, tag);
  return returnedTagProblems(name, shape.element, tag, variableNamed(fn, tag)?.initializer);
}

type Placement = { readonly spread?: ts.JsxSpreadAttribute; readonly problem?: string };

function spreadsOfTheConstant(
  fn: ts.FunctionDeclaration,
  call: ts.CallExpression,
): ts.JsxSpreadAttribute[] {
  const constant = call.parent;
  if (!ts.isVariableDeclaration(constant)) return [];
  return descendants(fn)
    .filter(ts.isJsxSpreadAttribute)
    .filter(({ expression }) => expression.getText() === constant.name.getText());
}

function isChildless(element: ts.Node): boolean {
  const tag = tagOf(element);
  if (tag === undefined || !intrinsicElement.test(tag.tagName.getText())) return false;
  return !ts.isJsxElement(element) || rendered(element.children).length === 0;
}

function elementUnder(spread: ts.JsxSpreadAttribute): ts.Node {
  const tag = spread.parent.parent;
  return ts.isJsxOpeningElement(tag) ? tag.parent : tag;
}

function isBodyOfTheElement(
  fn: ts.FunctionDeclaration,
  body: ts.Node,
  spread: ts.JsxSpreadAttribute,
): boolean {
  if (body === fn.body) return true;
  return (
    ts.isArrowFunction(body.parent) &&
    body.parent.body === body &&
    ts.isJsxExpression(body.parent.parent) &&
    descendants(body).includes(spread)
  );
}

function placementOf(fn: ts.FunctionDeclaration, call: ts.CallExpression): Placement {
  const written = call.getText();
  const inline = `spread ${written} inline on the element it styles, as {...${written}}.`;
  const once = `make ${written} a constant in the body of the component, or of the function in the JSX that draws the element, one for each element, and spread it once: the browser reads the spread of an element with no children twice and the server once, so an inline call shifts the hydration ids of all that follows.`;
  const { parent } = call;
  if (ts.isJsxSpreadAttribute(parent)) {
    return isChildless(elementUnder(parent))
      ? { spread: parent, problem: once }
      : { spread: parent };
  }
  const spreads = spreadsOfTheConstant(fn, call);
  const [spread] = spreads;
  if (spread === undefined || !spreads.some((found) => isChildless(elementUnder(found)))) {
    return { problem: inline };
  }
  const isMadeOnce =
    spreads.length === 1 && isBodyOfTheElement(fn, parent.parent.parent.parent, spread);
  return isMadeOnce ? { spread } : { problem: once };
}

function partsBoundAtEachCall(binding: ts.CallExpression | undefined): Set<string> {
  const slots = binding?.arguments[1];
  if (slots === undefined || !ts.isObjectLiteralExpression(slots)) return new Set();
  return new Set(
    slots.properties.flatMap((slot) =>
      ts.isPropertyAssignment(slot) &&
      ts.isArrowFunction(slot.initializer) &&
      slot.initializer.parameters.length > 0
        ? [slot.name.getText()]
        : [],
    ),
  );
}

type PartNames = {
  readonly control: string | undefined;
  readonly carried: string | undefined;
  readonly placed: ReadonlySet<string>;
};

function namesOnePart(call: ts.CallExpression, placed: PartNames["placed"]): boolean {
  const [argument, given, ...others] = call.arguments;
  if (argument === undefined || !ts.isStringLiteral(argument)) return false;
  return (
    (given === undefined || ts.isArrowFunction(given)) &&
    (others.length === 0 ||
      placed.has(argument.text) ||
      (others.length === 1 && ts.isArrowFunction(others[0])))
  );
}

function isControlTag(
  fn: ts.FunctionDeclaration,
  call: ts.CallExpression,
  { control, carried }: PartNames,
  tag: string,
): boolean {
  const [argument] = call.arguments;
  if (argument === undefined || !ts.isStringLiteral(argument)) return false;
  return (
    (argument.text === control && isDynamicRoot(variableNamed(fn, tag)?.initializer)) ||
    (argument.text === carried && isLibraryComponent(tag))
  );
}

function partProblems(fn: ts.FunctionDeclaration, names: PartNames): string[] {
  return callsOf(fn, partBinding).flatMap((call) => {
    const problems: string[] = [];
    if (!namesOnePart(call, names.placed)) {
      problems.push(
        `name the part in ${call.getText()} with one string literal, and give the props of that element, if it takes any, as one arrow function. One more arrow function after it says when a press moves the part. Only a part whose slot is a function of the place takes the place after them.`,
      );
    }
    const { spread: holder, problem } = placementOf(fn, call);
    if (problem !== undefined) problems.push(problem);
    if (holder === undefined) return problems;
    const element = holder.parent.parent;
    const jsxTag =
      ts.isJsxOpeningElement(element) || ts.isJsxSelfClosingElement(element) ? element : undefined;
    const tag = jsxTag?.tagName.getText() ?? element.getText();
    const isDrawn = jsxTag !== undefined && drawsAPart(jsxTag, holder);
    if (!intrinsicElement.test(tag) && !isControlTag(fn, call, names, tag) && !isDrawn) {
      problems.push(
        `spread {...${call.getText()}} on an element such as <div>, or as the one spread on a component of the library that draws the part, not on <${tag}>: a part is one element, and a second spread could replace its class. Give the props of that component as the arrow function of ${partBinding}, and name it in drawnBy of the fixture in packages/core/tests/fixtures.`,
      );
    }
    return problems;
  });
}

const mergedPropsName = "props";

function mergesItsParameterFirst(fn: ts.FunctionDeclaration): boolean {
  const [parameter] = fn.parameters;
  const [first] = fn.body?.statements ?? [];
  if (parameter === undefined || first === undefined || !ts.isVariableStatement(first)) {
    return false;
  }
  const [declaration, ...others] = first.declarationList.declarations;
  const call = declaration?.initializer;
  if (call === undefined || !ts.isCallExpression(call) || others.length > 0) return false;
  const [, merged] = call.arguments;
  return (
    isConst(declaration) &&
    ts.isIdentifier(declaration.name) &&
    declaration.name.text === mergedPropsName &&
    isWithDefaults(librarySources, call) &&
    merged !== undefined &&
    declarationsOfSymbol(symbolOf(librarySources, merged)).includes(parameter)
  );
}

function exportProblems(name: string, source: ts.SourceFile): string[] {
  const propsType = `${name}Props`;
  const exported = exportedNames(source);
  return exported.filter((found) => found !== name).join() === propsType && exported.includes(name)
    ? []
    : [
        `export one function named "${name}", its props type "${propsType}", and nothing else (found: ${exported.join(", ") || "nothing"}).`,
      ];
}

function parameterProblems(name: string, fn: ts.FunctionDeclaration): string[] {
  const propsType = `${name}Props`;
  const parameter = fn.parameters[0];
  const merged = mergesItsParameterFirst(fn);
  const named = parameter?.name.getText();
  const typeParameters = (fn.typeParameters ?? []).map((each) => each.name.text).join(", ");
  const parameterType = typeParameters === "" ? propsType : `${propsType}<${typeParameters}>`;
  return [
    ...(fn.parameters.length === 1 && (named === "props" || (named === "rawProps" && merged))
      ? []
      : [
          'take one parameter named "props", or one named "rawProps" that its first statement merges as `const props = withDefaults(defaults, rawProps);`: one const named props, given by withDefaults of defaults.ts with that parameter.',
        ]),
    ...(parameter?.type?.getText() === parameterType ? [] : [`type props as ${parameterType}.`]),
  ];
}

const makesStyles = (node: ts.Expression | undefined): boolean =>
  node !== undefined && ts.isCallExpression(node) && node.expression.getText() === stylesFactory;

function takesEachPartFromSharedStyles(initializer: ts.Expression | undefined): boolean {
  if (initializer === undefined || !ts.isObjectLiteralExpression(initializer)) return false;
  const owners = initializer.properties.map((property) =>
    ts.isPropertyAssignment(property) && ts.isPropertyAccessExpression(property.initializer)
      ? property.initializer.expression
      : undefined,
  );
  const [shared] = owners;
  if (shared === undefined || owners.some((owner) => owner?.getText() !== shared.getText())) {
    return false;
  }
  return declarationsOfSymbol(symbolOf(librarySources, shared)).some(
    (declaration) =>
      ts.isVariableDeclaration(declaration) &&
      descendants(declaration.getSourceFile()).some(
        (node) => ts.isExpression(node) && makesStyles(node),
      ),
  );
}

function sharesALook(source: ts.SourceFile, node: ts.Expression | undefined): boolean {
  const own = sharedLookCall(node)?.own.getText();
  if (own === undefined) return false;
  const drawn = variableNamed(source, own)?.initializer;
  return makesStyles(drawn) || sharesALook(source, drawn);
}

function stylesProblems(source: ts.SourceFile, shape: PropsShape): string[] {
  const initializer = variableNamed(source, stylesVariable)?.initializer;
  return [
    ...(shape.stylesApi?.getText() === stylesApiTypeArgument
      ? []
      : [
          `pass ${stylesApiTypeArgument} as the second type argument of ${shape.kind}, so classes and styles name exactly the parts of ${stylesVariable}.`,
        ]),
    ...(makesStyles(initializer) ||
    sharesALook(source, initializer) ||
    takesEachPartFromSharedStyles(initializer)
      ? []
      : [
          `declare the styles once, as \`const ${stylesVariable} = ${stylesFactory}({ ... })\`, keyed by part, or as \`const ${stylesVariable} = ${withSharedLook.name}(look, own)\` where two components draw the same look, with \`const own = ${stylesFactory}({ ... })\`, or name for each part the style that one module shares among components, as { root: sharedStyles.root }.`,
        ]),
  ];
}

function behaviourBindingOf(call: ts.CallExpression | undefined): ts.CallExpression | undefined {
  const holder = call?.parent;
  return holder !== undefined &&
    ts.isCallExpression(holder) &&
    holder.arguments[0] === call &&
    bindsABehaviour(holder)
    ? holder
    : undefined;
}

function boundNames(declaration: ts.Node | undefined): string[] {
  return declaration !== undefined &&
    ts.isVariableDeclaration(declaration) &&
    isConst(declaration) &&
    ts.isObjectBindingPattern(declaration.name)
    ? declaration.name.elements.map((element) => element.getText())
    : [];
}

function callsPartsOnce(
  name: string,
  fn: ts.FunctionDeclaration,
  calls: ts.CallExpression[],
  binding: ts.CallExpression | undefined,
): boolean {
  const [call] = calls;
  const declaration = (binding ?? call)?.parent;
  const bound = boundNames(declaration);
  const [componentName, compiled, consumer] = call?.arguments ?? [];
  const statement = declaration?.parent.parent;
  return (
    calls.length === 1 &&
    statement?.parent === fn.body &&
    bound.includes(rootBinding) &&
    !bound.some((found) => found !== rootBinding && found !== partBinding) &&
    componentName !== undefined &&
    takesItsVariables(componentName, name, fn) &&
    compiled?.getText() === stylesVariable &&
    consumer?.getText() === "props"
  );
}

function strayBinderProblems(
  source: ts.SourceFile,
  binding: ts.CallExpression | undefined,
): string[] {
  return referencesToTheBinder(source)
    .filter((found) => found !== binding?.expression)
    .map(
      (stray) =>
        `call ${behaviourBinder} only as the component's one binding, with its ${partsHelper} call as the first argument, written there, and bind every part in that one call: line ${lineOf(stray)} refers to ${behaviourBinder} in ${stray.parent.getText().split("\n")[0]}.`,
    );
}

function handSetProblems(fn: ts.FunctionDeclaration): string[] {
  return descendants(fn)
    .filter(
      (node): node is ts.JsxAttribute =>
        ts.isJsxAttribute(node) && ["class", "style"].includes(node.name.getText()),
    )
    .map(
      (attribute) =>
        `set no ${attribute.name.getText()} by hand: ${partsHelper} gives the root and each part its class and style.`,
    );
}

const drawingModuleFiles = drawingModules.map(({ module, ...drawing }) => ({
  ...drawing,
  file: `packages/core/src/${module}.tsx`,
}));

type Drawing = { readonly source: ts.SourceFile; readonly fn: ts.FunctionDeclaration };

function drawingModuleOf(name: string): Drawing | undefined {
  const listed = drawingModuleFiles.find(({ component }) => component === name);
  if (listed === undefined) return undefined;
  const source = typedSource(join(repositoryRoot, listed.file));
  const fn = source.statements.find(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === listed.draws,
  );
  if (fn === undefined) throw new Error(`${listed.file}: declare the function ${listed.draws}.`);
  return { source, fn };
}

function componentProblems(name: string, source: ts.SourceFile): string[] {
  const propsType = `${name}Props`;
  const declarations = source.statements.filter(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === name,
  );
  const fn = declarations.find((declaration) => declaration.body !== undefined);
  const exported = exportProblems(name, source);
  if (!fn?.body) {
    return [
      ...exported,
      `declare "export function ${name}(props ...)" and nothing that replaces it.`,
    ];
  }
  const typed = [...exported, ...parameterProblems(name, fn)];
  const shape = propsShapeOf(
    source.statements.find(
      (statement): statement is ts.TypeAliasDeclaration =>
        ts.isTypeAliasDeclaration(statement) && statement.name.text === propsType,
    ),
  );
  if (!shape) {
    return [
      ...typed,
      `declare \`export type ${propsType}\` as ${polymorphicPropsType}<T, ${stylesApiTypeArgument}, OwnProps> for a root that \`component\` picks, or as ${elementPropsType}<"element", ${stylesApiTypeArgument}, OwnProps> for a root that is always one element, both from ${partsHelperFile}.`,
    ];
  }
  const drawing = drawingModuleOf(name) ?? { source, fn };
  const styled = [...typed, ...stylesProblems(drawing.source, shape)];
  const calls = callsOf(drawing.fn, partsHelper);
  const [call] = calls;
  const binding = behaviourBindingOf(call);
  if (!callsPartsOnce(name, drawing.fn, calls, binding)) {
    return [
      ...styled,
      `call ${partsHelper} once, in a statement of the component's own body, as \`const { ${rootBinding}, ${partBinding} } = ${partsHelper}(<"${name}", or the variables ${variablesDefiner}("${name}", ...) gives in ${variablesFileOf(name)} when that file exists>, ${stylesVariable}, props, ...keptOffRoot)\` from ${partsHelperFile}, or as \`const { ${rootBinding}, ${partBinding} } = behaviour.${behaviourBinder}(${partsHelper}(...), { ... })\` with a behaviour from ${seams.join(" or ")}, so each bound part takes its slot there and none inline in JSX.`,
    ];
  }
  return [
    ...styled,
    ...strayBinderProblems(drawing.source, binding),
    ...overloadProblems(
      name,
      fn,
      declarations.filter((declaration) => declaration !== fn),
      shape,
    ),
    ...keptOffRootProblems(name, drawing.fn, call, shape),
    ...rootProblems(name, drawing.fn, shape, call),
    ...partProblems(drawing.fn, {
      control: partNamedBy(call, controlOption),
      carried: partNamedBy(call, "forwards"),
      placed: partsBoundAtEachCall(binding),
    }),
    ...handSetProblems(drawing.fn),
  ];
}

function problemsWith({ name, file, source }: Component): string[] {
  const where = relativePath(file);
  return componentProblems(name, source).map((problem) => `${where}: ${problem}`);
}

const bindsWithoutParts: readonly { file: string; reason: string }[] = [
  {
    file: "packages/core/src/bind-tree-nodes.ts",
    reason:
      "Tree draws an element of each part for every node, at any depth, so each node binds its parts as it is drawn, and a row that shows a load takes the look of one without the behaviour",
  },
  {
    file: "packages/core/src/popover-target.tsx",
    reason:
      "it renders no element of its own: it puts the behaviour's props on the element the app gives, which keeps its own look",
  },
  {
    file: "packages/core/src/ring-section.tsx",
    reason:
      "RingProgress reads out each section by itself, so each binds the ring's curve to its own value as it is drawn",
  },
  {
    file: "packages/core/src/scroll-area-bar.tsx",
    reason:
      "ScrollArea draws a scrollbar for each axis and takes one away while it lives, so each binds its parts as it is drawn, and the behaviour lets go of them with it",
  },
  {
    file: "packages/core/src/tooltip-base.ts",
    reason:
      "it puts the behaviour's props of the trigger on the element the app gives, which keeps its own look",
  },
];

const styledOutsideAComponent: readonly { file: string; reason: string }[] = [
  {
    file: "packages/core/src/popover-overlay.tsx",
    reason:
      "it renders the exported Overlay under the part name of Popover, and it is no component that an app writes",
  },
  ...drawingModuleFiles,
];

const filesOf = (listed: readonly { readonly file: string }[]) => listed.map(({ file }) => file);

test("the library has components to check", () => {
  expect(libraries.length).toBeGreaterThan(0);
  expect(components.length).toBeGreaterThan(1);
});

test(
  "every component is written the one way: one function, and its root and every other part from one createParts call, which a behaviour binds only as the first argument of its bind, and every reference to that bind is the callee of a component's one binding, but in a module that draws one of several elements of a part",
  {
    tags: [
      "rule:component-one-shape-function",
      "rule:component-variables-sit-beside",
      "rule:childless-part-is-made-once",
    ],
  },
  () => {
    const componentFiles = components.map(({ file }) => file);
    const exempt = [...seams, ...filesOf(bindsWithoutParts)];
    const boundElsewhere = librarySourceFiles
      .filter((file) => !componentFiles.includes(file) && !exempt.includes(relativePath(file)))
      .flatMap((file) =>
        referencesToTheBinder(typedSource(file)).map(
          (reference) =>
            `${relativePath(file)}:${lineOf(reference)}: ${reference.parent.getText().split("\n")[0]} refers to ${behaviourBinder} outside a component. Only a component binds a behaviour, to its own ${partsHelper} call. A module that draws one of several elements of a part binds what that component gives it: name it in bindsWithoutParts with the reason.`,
        ),
      );

    expect(components.some(({ source }) => behaviourBindings(source).length > 0)).toBe(true);
    expect([...components.flatMap(problemsWith), ...boundElsewhere]).toEqual([]);
    for (const { file, reason } of bindsWithoutParts) {
      const source = typedSource(join(repositoryRoot, file));
      expect(
        [referencesToTheBinder(source).length, descendants(source).filter(callsCreateParts).length],
        `${file} is listed because ${reason}, so it binds once and calls ${partsHelper} nowhere`,
      ).toEqual([1, 0]);
    }
  },
);

function childlessPartsMadeInline(source: ts.SourceFile): string[] {
  return descendants(source)
    .filter(ts.isJsxSpreadAttribute)
    .filter(
      (spread) =>
        ts.isCallExpression(spread.expression) &&
        ts.isPropertyAccessExpression(spread.expression.expression) &&
        spread.expression.expression.name.text === partBinding &&
        isChildless(elementUnder(spread)),
    )
    .map(
      (spread) =>
        `${relativePath(source.fileName)}:${lineOf(spread)}: make ${spread.expression.getText()} a constant in the function that draws the element, and spread the constant: the browser reads the spread of an element with no children twice and the server once, so an inline call shifts the hydration ids of all that follows.`,
    );
}

test(
  "a module that a component hands its part to makes the part of a childless element once, as the component itself does",
  { tags: ["rule:childless-part-is-made-once"] },
  () => {
    expect(
      librarySourceFiles.flatMap((file) => childlessPartsMadeInline(typedSource(file))),
    ).toEqual([]);
  },
);

const rootSources = {
  polymorphic: dynamicRootSource,
  shorthand: rootWithSpanShorthand("p"),
} as const;

function unread(): never {
  throw new Error("TypeScript could not read the sample.");
}

test.for([
  { span: "boolean", root: "shorthand", problems: 0 },
  { span: "boolean", root: "polymorphic", problems: 1 },
  { span: "number", root: "polymorphic", problems: 0 },
  { span: "number", root: "shorthand", problems: 1 },
] as const)(
  "a component with a $span span prop and the $root root has $problems problems",
  { tags: ["rule:component-one-shape-function"] },
  ({ span, root, problems }) => {
    const file = virtualFile(
      `type OwnProps = { span?: ${span} };
      export function Sample<T = "p">(props: OwnProps) {
        const Root = dynamic(() => ${rootSources[root]});
      }`,
      ".tsx",
    );
    const program = openProgram([file]);
    try {
      const nodes = descendants(program.sourceFile(file) ?? unread());
      const alias = nodes.find(ts.isTypeAliasDeclaration) ?? unread();
      const fn = nodes.find(ts.isFunctionDeclaration) ?? unread();
      expect(polymorphicRootProblems(fn, alias.type, "Root")).toHaveLength(problems);
    } finally {
      program.dispose();
    }
  },
);

test.for([
  { type: "{ a: 1; b: 2 }", names: ["a", "b"], unread: 0 },
  { type: 'Omit<{ a: 1; b: 2; c: 3 }, "a" | "c">', names: ["b"], unread: 0 },
  { type: 'Omit<{ a: 1; b: 2 } & { c: 3 }, "a"> & { d: 4 }', names: ["b", "c", "d"], unread: 0 },
  { type: "Omit<{ a: 1 }, string>", names: [], unread: 1 },
  { type: 'Omit<() => void, "a">', names: [], unread: 1 },
])(
  "the own props $type read as $names, with $unread unread",
  { tags: ["rule:component-one-shape-function"] },
  ({ type, names, unread: count }) => {
    const file = virtualFile(`type OwnProps = ${type};`, ".ts");
    const program = openProgram([file]);
    try {
      const nodes = descendants(program.sourceFile(file) ?? unread());
      const alias = nodes.find(ts.isTypeAliasDeclaration) ?? unread();
      const read = readType(alias.type);
      expect(read.members.map(staticPropertyName)).toEqual(names);
      expect(read.rest).toHaveLength(count);
    } finally {
      program.dispose();
    }
  },
);

test.for([
  { name: "Title", element: "h1", tag: "TitleRoot", problems: [] },
  {
    name: "Title",
    element: "h1",
    tag: "h1",
    problems: [
      "return <TitleRoot> as the root, not <h1>: the component that draws the root of Title.",
    ],
  },
  {
    name: "Loader",
    element: "span",
    tag: "TitleRoot",
    problems: [
      "return <LoaderRoot> as the root, not <TitleRoot>: the component that draws the root of Loader.",
    ],
  },
  { name: "Center", element: "div", tag: "div", problems: [] },
  {
    name: "Center",
    element: "div",
    tag: "TitleRoot",
    problems: ["return <div> as the root, not <TitleRoot>: the element ElementProps names."],
  },
])(
  "a $name that returns $tag as its root is told $problems",
  { tags: ["rule:component-one-shape-function"] },
  ({ name, element, tag, problems }) => {
    expect(returnedTagProblems(name, element, tag)).toEqual(problems);
  },
);

test(
  "a component whose root another component draws may not choose its element behind a flag",
  { tags: ["rule:component-one-shape-function"] },
  () => {
    const chosen = variableNamed(parseText(`const Root = ${flaggedRoot};`, ".tsx"), "Root");

    expect(returnedTagProblems("Center", "button", "Root", chosen?.initializer)).toEqual([]);
    expect(returnedTagProblems("Title", "button", "Root", chosen?.initializer)).toHaveLength(1);
  },
);

test.for([
  { call: 'part("a")', allowed: true },
  { call: 'part("a", () => given)', allowed: true },
  { call: 'part("a", () => given, (drawn) => isPressable(drawn))', allowed: true },
  { call: 'part("placed", () => given, place)', allowed: true },
  { call: "part(name)", allowed: false },
  { call: 'part("a", given)', allowed: false },
  { call: 'part("a", { style })', allowed: false },
  { call: 'part("a", () => given, isPressable)', allowed: false },
  { call: 'part("a", () => given, () => true, place)', allowed: false },
])(
  "the call `$call` is written the one way: $allowed",
  { tags: ["rule:component-one-shape-function"] },
  ({ call, allowed }) => {
    const found = descendants(parseText(`${call};`, ".tsx")).find(ts.isCallExpression) ?? unread();
    expect(namesOnePart(found, new Set(["placed"]))).toBe(allowed);
  },
);

test.for([
  { body: 'return <div {...part("a")}>text</div>;', advice: undefined },
  { body: 'const a = part("a"); return <circle {...a} />;', advice: undefined },
  { body: 'const input = part("input"); return <input {...input} />;', advice: undefined },
  { body: 'const icon = part("icon"); return <img src={p.icon} {...icon} />;', advice: undefined },
  { body: 'return <circle {...part("a")} />;', advice: "make" },
  { body: 'return <hr {...part("a")}></hr>;', advice: "make" },
  { body: 'const a = part("a"); return [<b {...a} />, <b {...a} />];', advice: "make" },
  { body: 'return each(() => { const a = part("a"); return <b {...a} />; });', advice: "make" },
  {
    body: 'return <p>{() => { const a = part("a"); return <b {...a} />; }}</p>;',
    advice: undefined,
  },
  {
    body: 'return <p>{() => { const a = part("a"); return [<b {...a} />, <b {...a} />]; }}</p>;',
    advice: "make",
  },
  { body: 'const a = part("a"); return <div {...a}>text</div>;', advice: "spread" },
  { body: 'const a = placed(part("a")); return <b {...a} />;', advice: "spread" },
])(
  "a part in `$body` is told to $advice",
  { tags: ["rule:childless-part-is-made-once"] },
  ({ body, advice }) => {
    const file = virtualFile(`export function Sample() { ${body} }`, ".tsx");
    const program = openProgram([file]);
    try {
      const nodes = descendants(program.sourceFile(file) ?? unread());
      const fn = nodes.find(ts.isFunctionDeclaration) ?? unread();
      const call =
        nodes.filter(ts.isCallExpression).find((found) => found.getText().startsWith("part(")) ??
        unread();
      expect(placementOf(fn, call).problem?.split(" ")[0]).toBe(advice);
    } finally {
      program.dispose();
    }
  },
);

test.for([
  { body: 'const input = part("input"); return <div {...root}><input {...input} /></div>;' },
  { body: 'return <div {...root}><select {...part("input")}>{p.children}</select></div>;' },
])(
  "the control part of `$body` is found",
  { tags: ["rule:childless-part-is-made-once"] },
  ({ body }) => {
    const file = virtualFile(
      `export function Sample() { const { root, part } = createParts(v, s, p, { control: "input" }); ${body} }`,
      ".tsx",
    );
    const program = openProgram([file]);
    try {
      const nodes = descendants(program.sourceFile(file) ?? unread());
      const fn = nodes.find(ts.isFunctionDeclaration) ?? unread();
      const call = nodes.find(ts.isCallExpression) ?? unread();
      const [root] = jsxTags(fn);
      const target = targetOf(fn, root ?? unread(), call);
      expect(typeof target === "string" ? target : target.tagName.getText()).toMatch(
        /^(input|select)$/,
      );
    } finally {
      program.dispose();
    }
  },
);

test.for([
  { panel: '<Show when={a}><div {...part("panel")} /></Show>', problems: 0 },
  { panel: '<Show when={a} fallback={b}><div {...part("panel")} /></Show>', problems: 1 },
  { panel: '<Show when={a}><div {...part("label")} /></Show>', problems: 1 },
  { panel: '<Show when={a}><div {...part("panel")} /><i /></Show>', problems: 1 },
])(
  "after a root whose fixture is followedBy the panel, `$panel` has $problems problems",
  { tags: ["rule:component-one-shape-function"] },
  ({ panel, problems }) => {
    const file = virtualFile(
      `export function Sample() { return <><a {...root} />${panel}</>; }`,
      ".tsx",
    );
    const program = openProgram([file]);
    try {
      const nodes = descendants(program.sourceFile(file) ?? unread());
      const root = nodes.find(ts.isJsxSelfClosingElement) ?? unread();
      expect(besideProblems(root, "panel")).toHaveLength(problems);
    } finally {
      program.dispose();
    }
  },
);

function callsCreateParts(node: ts.Node): boolean {
  if (!ts.isCallExpression(node)) return false;
  const called = calledDeclaration(librarySources, node);
  return (
    called !== undefined &&
    relativePath(fileOf(called)) === partsHelperFile &&
    ts.isFunctionDeclaration(called) &&
    called.name?.text === partsHelper
  );
}

test("only a Component.tsx calls createParts, so a module that renders a styled element is held to the component checks", () => {
  const componentFiles = components.map(({ file }) => file);
  const violations = librarySourceFiles
    .filter((file) => !componentFiles.includes(file))
    .filter((file) => !filesOf(styledOutsideAComponent).includes(relativePath(file)))
    .flatMap((file) =>
      descendants(typedSource(file))
        .filter(callsCreateParts)
        .map(
          (call) =>
            `${relativePath(file)}:${lineOf(call)}: ${firstLine(call)} styles an element outside a component. Move it into a Component.tsx of its own.`,
        ),
    );

  expect(components.some(({ source }) => descendants(source).some(callsCreateParts))).toBe(true);
  expect(violations).toEqual([]);
  for (const { file, reason } of styledOutsideAComponent) {
    expect(
      descendants(typedSource(join(repositoryRoot, file))).filter(callsCreateParts),
      `${file} is listed because ${reason}, so it calls ${partsHelper} once`,
    ).toHaveLength(1);
  }
});

const mergedTypeName = "WithDefaults";
const fallbackOperators = new Set([
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
]);
const absenceComparisons = new Set([
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
]);
const presentWhen = new Set([
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
]);

function isAbsent(expression: ts.Expression): boolean {
  const bare = unwrapped(expression);
  return (
    bare.kind === ts.SyntaxKind.NullKeyword ||
    (ts.isIdentifier(bare) && bare.text === "undefined") ||
    ts.isVoidExpression(bare)
  );
}

function readOf(program: Program, expression: ts.Expression) {
  const bare = unwrapped(expression);
  const read = memberRead(program, bare);
  if (read === undefined) {
    const [declaration] = isValueReference(bare) ? declarationsOf(program, bare) : [];
    return declaration && { owner: declaration, names: [] as string[] };
  }
  const [owner] = ts.isExpression(read.owner) ? declarationsOf(program, read.owner) : [];
  return owner && { owner, names: read.names };
}

function sameRead(program: Program, one: ts.Expression, other: ts.Expression): boolean {
  const first = readOf(program, one);
  const second = readOf(program, other);
  return (
    first !== undefined &&
    second !== undefined &&
    first.owner === second.owner &&
    first.names.join("\n") === second.names.join("\n")
  );
}

type ReadsAProp = (expression: ts.Expression) => boolean;

function comparedToAbsent(test: ts.BinaryExpression): ts.Expression | undefined {
  if (isAbsent(test.right)) return test.left;
  return isAbsent(test.left) ? test.right : undefined;
}

function comparedBranch(
  readsAProp: ReadsAProp,
  test: ts.BinaryExpression,
  whenTrue: ts.Expression,
  whenFalse: ts.Expression,
): ts.Expression | undefined {
  const read = comparedToAbsent(test);
  if (read === undefined || !readsAProp(read)) return undefined;
  return presentWhen.has(test.operatorToken.kind) ? whenFalse : whenTrue;
}

function absentBranch(
  program: Program,
  readsAProp: ReadsAProp,
  { condition, whenTrue, whenFalse }: ts.ConditionalExpression,
): ts.Expression | undefined {
  const test = unwrapped(condition);
  if (ts.isPrefixUnaryExpression(test) && test.operator === ts.SyntaxKind.ExclamationToken) {
    return readsAProp(test.operand) && sameRead(program, test.operand, whenFalse)
      ? whenTrue
      : undefined;
  }
  if (ts.isBinaryExpression(test) && absenceComparisons.has(test.operatorToken.kind)) {
    return comparedBranch(readsAProp, test, whenTrue, whenFalse);
  }
  return readsAProp(test) && sameRead(program, test, whenTrue) ? whenFalse : undefined;
}

function fallbacksIn(program: Program, source: ts.SourceFile, isProp: (node: ts.Node) => boolean) {
  const readsAProp: ReadsAProp = (expression) => isProp(unwrapped(expression));
  const isLiteral = (expression: ts.Expression | undefined) =>
    expression !== undefined &&
    !readsAProp(expression) &&
    literalTypeAt(program, expression) !== undefined;
  return descendants(source).filter((node) => {
    if (ts.isBinaryExpression(node) && fallbackOperators.has(node.operatorToken.kind)) {
      return readsAProp(node.left) && isLiteral(node.right);
    }
    if (ts.isConditionalExpression(node)) return isLiteral(absentBranch(program, readsAProp, node));
    if (ts.isBindingElement(node)) return isProp(node) && isLiteral(node.initializer);
    return false;
  });
}

type Analysis = {
  readonly program: Program;
  readonly components: LibraryComponent[];
  readonly sources: readonly ts.SourceFile[];
  readonly holdingDefaults: readonly ts.Identifier[];
};

let analysed: Analysis | undefined;

beforeAll(() => {
  const { program, elementFile } = openLibraryProgram();
  const sources = librarySourcesOf().flatMap((file) => program.sourceFile(file) ?? []);
  const values = sources.flatMap((source) =>
    descendants(source).filter(
      (node): node is ts.Identifier => ts.isIdentifier(node) && !isInTypePosition(node),
    ),
  );
  analysed = {
    program,
    components: componentsIn(program, elementFile),
    sources,
    holdingDefaults: nodesHoldingDefaults(program, values),
  };
}, libraryAnalysisTimeout);

afterAll(() => analysed?.program.dispose());

function analysis() {
  if (analysed === undefined) throw new Error("The library has not been analysed.");
  return analysed;
}

test(
  "a component's defaults have one source: each withDefaults call of the library takes a Defaults that defaultsOf made, whose type gives one literal for each prop, and merges it into the first parameter of a component's implementation or of a library function such an implementation passes its own first parameter to; each default is a prop of that component, and a variable that holds a Defaults is read only as the first argument of withDefaults or by the component's varsResolver, so the controls read every default from the type at those calls",
  { tags: ["rule:component-defaults-props-defaultsof"], timeout: 60_000 },
  () => {
    const {
      program,
      components: analysedComponents,
      sources,
      holdingDefaults: holding,
    } = analysis();
    const where = (node: ts.Node) => `${relativePath(fileOf(node))}:${lineOf(node)}`;
    const calls = sources.flatMap((source) =>
      descendants(source).filter(
        (node): node is ts.CallExpression =>
          ts.isCallExpression(node) && isWithDefaults(program, node),
      ),
    );
    const given = analysedComponents.flatMap(({ name, declarations, props }) => {
      const own = new Set(props.flatMap((prop) => prop.declarations));
      return declarations.flatMap((declaration) =>
        ts.isFunctionDeclaration(declaration)
          ? defaultsGivenIn(program, declaration).map((defaults) => ({ name, own, ...defaults }))
          : [],
      );
    });
    const merged = new Set(given.map(({ call }) => call));
    const unread = calls
      .filter((call) => !merged.has(call))
      .map(
        (call) =>
          `${where(call)}: this withDefaults call does not merge into the first parameter of a component's implementation, or of a library function that one passes its own first parameter to, so the controls show none of its defaults.`,
      );
    const wrong = given.flatMap(({ name, own, call, values, problems }) => [
      ...problems.map((problem) => `${where(call)}: ${name}: ${problem}`),
      ...[...values.keys()]
        .filter((declaration) => !own.has(declaration))
        .map(
          (declaration) =>
            `${where(call)}: ${name}: it gives a default to ${where(declaration)}, which is not one of its props, so the controls cannot show it.`,
        ),
    ]);
    const isDeclaredHere = (node: ts.Identifier) =>
      (ts.isVariableDeclaration(node.parent) ||
        ts.isParameterDeclaration(node.parent) ||
        ts.isTypeAliasDeclaration(node.parent)) &&
      node.parent.name === node;
    const isInWithDefaults = (node: ts.Identifier) => {
      const fn = findAncestor(node, ts.isFunctionDeclaration);
      return (
        fn !== undefined &&
        fileOf(fn) === sharedDefaults &&
        calls.some((call) => calledDeclaration(program, call) === fn)
      );
    };
    const isOfTheResolver = (node: ts.Node | undefined) =>
      node !== undefined && relativePath(fileOf(node)) === resolverModule;
    const fillsForTheResolver = new Set(
      sources
        .filter(isOfTheResolver)
        .flatMap(descendants)
        .filter(ts.isCallExpression)
        .map((call) => calledDeclaration(program, call)),
    );
    const isReadByTheResolver = (node: ts.Identifier) => {
      const fn = findAncestor(node, ts.isFunctionDeclaration);
      return (
        isOfTheResolver(node) ||
        (fn !== undefined && fileOf(fn) === sharedDefaults && fillsForTheResolver.has(fn)) ||
        (ts.isCallExpression(node.parent) &&
          isOfTheResolver(calledDeclaration(program, node.parent)))
      );
    };
    const isMerged = (node: ts.Identifier) =>
      ts.isCallExpression(node.parent) &&
      node.parent.arguments[0] === node &&
      isWithDefaults(program, node.parent);
    const readElsewhere = holding
      .filter(
        (node) =>
          !isDeclaredHere(node) &&
          !isMerged(node) &&
          !isInWithDefaults(node) &&
          !isReadByTheResolver(node),
      )
      .map((node) =>
        ts.isImportSpecifier(node.parent) ||
        ts.isExportSpecifier(node.parent) ||
        ts.isImportClause(node.parent)
          ? `${where(node)}: ${node.text} is a Defaults ${ts.isExportSpecifier(node.parent) ? "exported" : "imported"} here. A component's defaults are declared in its own module, by defaultsOf of its own props type, and merged there, so the controls and a reader find them beside the component; declare them there instead of sharing them across modules.`
          : `${where(node)}: ${node.text} holds a Defaults and is read here, neither as the first argument of withDefaults nor for the component's varsResolver, so whatever it gives the component is a default the controls cannot see. Read the defaults from the props withDefaults returns.`,
      );

    expect(calls.length).toBeGreaterThan(0);
    expect(holding.length).toBeGreaterThan(0);
    expect([...unread, ...wrong, ...readElsewhere]).toEqual([]);
  },
);

test("the library's components give props to check", () => {
  const { components: analysedComponents } = analysis();
  expect(
    analysedComponents.flatMap(({ props }) => props.flatMap(({ declarations }) => declarations))
      .length,
  ).toBeGreaterThan(0);
});

test.for(librarySourcesOf().map((file) => [relativePath(file), file] as const))(
  "%s falls back to no literal for a prop, with ??, ||, ??=, ||=, a conditional on whether it is given or one that spells || or a destructuring default, since the controls read a default only from withDefaults",
  ([, file]) => {
    const { program, components: analysedComponents } = analysis();
    const propDeclarations = new Set(
      analysedComponents.flatMap(({ props }) => props.flatMap(({ declarations }) => declarations)),
    );
    const propNames = new Set(
      analysedComponents.flatMap(({ props }) => props.map(({ name }) => name)),
    );
    const isMerged = (owner: ts.Node) => {
      const alias = program.checker.getTypeAtLocation(owner)?.getAliasSymbol();
      return declarationsOfSymbol(alias).some(
        (declaration) =>
          ts.isTypeAliasDeclaration(declaration) &&
          declaration.name.text === mergedTypeName &&
          fileOf(declaration) === sharedDefaults,
      );
    };
    const isProp = (node: ts.Node) => {
      if (
        memberDeclarations(program, node).some((declaration) => propDeclarations.has(declaration))
      ) {
        return true;
      }
      const read = memberRead(program, node);
      return (
        read !== undefined && isMerged(read.owner) && read.names.some((name) => propNames.has(name))
      );
    };
    const source = program.sourceFile(file);
    if (source === undefined) throw new Error(`${relativePath(file)} is not in the program.`);
    const problems = fallbacksIn(program, source, isProp).map(
      (node) =>
        `${relativePath(file)}:${lineOf(node)}: ${node.getText()} falls back to a literal the controls cannot read. Give the prop its default in the component's \`const defaults = defaultsOf<Props>(name)({ ... })\`, merged with withDefaults, and read the prop.`,
    );

    expect(problems).toEqual([]);
  },
);
