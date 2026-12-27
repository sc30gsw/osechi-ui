import { type Context, defineRule, type ESTree } from "vite-plus/lint/plugins";
import { bindingOf, type Func, isFunction } from "#/scripts/lint/solid-syntax.ts";

const boxReads: ReadonlySet<string> = new Set(["boundingBox", "getBoundingClientRect"]);
const sizes: ReadonlySet<string> = new Set(["width", "height"]);
const exactMatchers: ReadonlySet<string> = new Set([
  "toBe",
  "toEqual",
  "toStrictEqual",
  "toMatchObject",
]);
const withoutTheNumber: ReadonlySet<string> = new Set([
  "round",
  "floor",
  "ceil",
  "trunc",
  "toFixed",
  "closeTo",
]);
const loosens: ReadonlySet<string> = new Set(["closeTo", "any", "anything"]);
const handsOverEachItem: ReadonlySet<string> = new Set([
  "map",
  "flatMap",
  "forEach",
  "reduce",
  "some",
  "every",
  "filter",
  "find",
  "sort",
  "toSorted",
]);
const givesOneResultPerItem: ReadonlySet<string> = new Set(["map", "flatMap"]);
const keepsItsItems: ReadonlySet<string> = new Set(["filter", "find", "sort", "toSorted"]);
const givesBackItsArguments: ReadonlySet<string> = new Set(["Promise", "Math", "Object", "Array"]);
const exactOperators: ReadonlySet<string> = new Set(["+", "-", "*", "/", "===", "!==", "==", "!="]);
const anyItem = "*";
const longestPathOfARecursion = 8;

const message =
  "Firefox gives an element's box as single-precision numbers, so a 32 px button far down the page can read 32.00001525878906. Read the size with `sizeOf` of apps/playground/tests/support/size-of.ts, round it to hundredths with `Math.round(size * 100) / 100`, or compare it with `toBeCloseTo`.";

type Step = { readonly node: ESTree.Node; readonly path: readonly string[] };

function memberName(node: ESTree.Node): string | undefined {
  return node.type === "MemberExpression" && !node.computed && node.property.type === "Identifier"
    ? node.property.name
    : undefined;
}

function placeRead(node: ESTree.MemberExpression): string {
  const { property } = node;
  const literal = property.type === "Literal" ? property.value : undefined;
  return memberName(node) ?? (literal === undefined ? anyItem : String(literal));
}

function isItem(name: string | undefined): boolean {
  return name !== undefined && (name === anyItem || /^\d+$/.test(name));
}

function withoutItems(path: readonly string[]): readonly string[] {
  const at = path.findIndex((name) => !isItem(name));
  return at === -1 ? [] : path.slice(at);
}

function keyName(node: ESTree.Node): string | undefined {
  return node.type === "Property" && !node.computed && node.key.type === "Identifier"
    ? node.key.name
    : undefined;
}

function childrenOf(context: Context, node: ESTree.Node): ESTree.Node[] {
  return (context.sourceCode.visitorKeys[node.type] ?? [])
    .flatMap((key): unknown => Reflect.get(node, key))
    .filter((child): child is ESTree.Node => typeof child === "object" && child !== null);
}

function returnedBy(context: Context, node: ESTree.Node): ESTree.Node[] {
  if (node.type === "ReturnStatement") return node.argument ? [node.argument] : [];
  if (isFunction(node)) return [];
  return childrenOf(context, node).flatMap((child) => returnedBy(context, child));
}

function resultsOf(context: Context, { body }: Func): ESTree.Node[] {
  if (!body) return [];
  return body.type === "BlockStatement" ? returnedBy(context, body) : [body];
}

function placeTaken(taken: ESTree.Node, pattern: ESTree.Node): string | undefined {
  if (pattern.type !== "ArrayPattern") return keyName(pattern);
  const at = pattern.elements.findIndex((element) => element === taken);
  return pattern.elements[at]?.type === "RestElement" ? anyItem : String(at);
}

function placesTakenBy(name: ESTree.Node | undefined): string[] {
  const places: string[] = [];
  let taken = name;
  for (let up = taken?.parent; taken && up; up = up.parent) {
    if (up.type === "VariableDeclarator" || isFunction(up)) break;
    const place = placeTaken(taken, up);
    if (place !== undefined) places.unshift(place);
    taken = up;
  }
  return places;
}

function isNothing(node: ESTree.Node): boolean {
  return (
    (node.type === "Literal" && node.value === null) ||
    (node.type === "Identifier" && node.name === "undefined")
  );
}

function givesAnswer(node: ESTree.Node): boolean {
  return node.type === "BinaryExpression" || node.type === "LogicalExpression";
}

function holds(outer: ESTree.Node, inner: ESTree.Node): boolean {
  return outer.range[0] <= inner.range[0] && inner.range[1] <= outer.range[1];
}

function givesFunction(context: Context, node: ESTree.Node): boolean {
  if (node.type !== "Identifier") return isFunction(node);
  const definition = bindingOf(context, node, node.name)?.defs[0];
  if (definition?.type === "ImportBinding") return true;
  const origin = definition?.type === "Parameter" ? undefined : definition?.node;
  if (!origin) return false;
  return isFunction(origin.type === "VariableDeclarator" ? (origin.init ?? origin) : origin);
}

function originOfVariable(origin: ESTree.VariableDeclarator, path: readonly string[]): Step[] {
  if (origin.init) return [{ node: origin.init, path }];
  const loop = origin.parent.parent;
  return loop?.type === "ForOfStatement" ? [{ node: loop.right, path: [anyItem, ...path] }] : [];
}

function originOfParameter(owner: Func, taken: ESTree.Node, path: readonly string[]): Step[] {
  const call = owner.parent;
  if (call?.type !== "CallExpression" || call.callee.type !== "MemberExpression") return [];
  const name = memberName(call.callee) ?? "";
  const item = owner.params[name === "reduce" ? 1 : 0];
  if (!item || !holds(item, taken)) return [];
  return [
    { node: call.callee.object, path: handsOverEachItem.has(name) ? [anyItem, ...path] : path },
  ];
}

function originOf(
  context: Context,
  node: Extract<ESTree.Node, { type: "Identifier" }>,
  path: Step["path"],
): Step[] {
  const definition = bindingOf(context, node, node.name)?.defs[0];
  if (!definition) return [];
  const origin = definition.node;
  const taken = [...placesTakenBy(definition.name), ...path];
  if (origin.type === "VariableDeclarator") return originOfVariable(origin, taken);
  if (!isFunction(origin)) return [];
  return definition.type === "Parameter"
    ? originOfParameter(origin, definition.name, taken)
    : [{ node: origin, path }];
}

function stepsFromCall(context: Context, node: ESTree.CallExpression, step: Step): Step[] {
  const { path } = step;
  const { callee } = node;
  const name = memberName(callee) ?? "";
  const all = (nodes: readonly ESTree.Node[], next = path) =>
    nodes.map((each) => ({ node: each, path: next }));
  const rounds = [callee, ...node.arguments].some((each) =>
    withoutTheNumber.has(memberName(each) ?? ""),
  );
  if (rounds) return [];
  if (callee.type !== "MemberExpression") {
    const inline = node.arguments.filter(isFunction);
    return all(inline.length > 0 ? inline : [callee]);
  }
  const { object } = callee;
  const passesOn =
    object.type === "Identifier" && givesBackItsArguments.has(object.name) && name !== "from";
  const made = node.arguments.filter((argument) => givesFunction(context, argument));
  if (made.length > 0 && !passesOn && !keepsItsItems.has(name)) {
    return all(made, givesOneResultPerItem.has(name) && isItem(path[0]) ? path.slice(1) : path);
  }
  const from = passesOn ? node.arguments : [object];
  if (name !== "entries") return all(from);
  const [, half, ...rest] = path;
  return half === "0" ? [] : all(from, [anyItem, ...rest]);
}

function stepsFromArray(
  context: Context,
  node: ESTree.ArrayExpression,
  path: Step["path"],
): Step[] {
  const [wanted, ...rest] = path;
  if (!isItem(wanted)) return childrenOf(context, node).map((item) => ({ node: item, path }));
  const spread = node.elements.some((element) => element?.type === "SpreadElement");
  const items =
    wanted === anyItem || spread
      ? childrenOf(context, node)
      : [node.elements[Number(wanted)] ?? []].flat();
  return items.map((item) => ({ node: item, path: item.type === "SpreadElement" ? path : rest }));
}

function stepsFromObject({ properties }: ESTree.ObjectExpression, path: Step["path"]): Step[] {
  const [wanted, ...rest] = path;
  if (wanted === undefined || isItem(wanted)) {
    return properties.map((property) => ({ node: property, path: [] }));
  }
  const own = properties.filter((property) => keyName(property) === wanted);
  return own.length === 0
    ? properties.map((property) => ({ node: property, path }))
    : own.flatMap((property) =>
        property.type === "Property" ? [{ node: property.value, path: rest }] : [],
      );
}

function stepsFrom(context: Context, step: Step): Step[] {
  const { node, path } = step;
  const all = (nodes: readonly ESTree.Node[]) => nodes.map((next) => ({ node: next, path }));
  if (isFunction(node)) return all(resultsOf(context, node));
  switch (node.type) {
    case "Identifier":
      return originOf(context, node, path);
    case "MemberExpression":
      return memberName(node) === "length"
        ? []
        : [{ node: node.object, path: [placeRead(node), ...path] }];
    case "CallExpression":
      return stepsFromCall(context, node, step);
    case "ArrayExpression":
      return stepsFromArray(context, node, path);
    case "ObjectExpression":
      return stepsFromObject(node, path);
    case "Property":
      return path.length === 0 ? all([node.value]) : [];
    case "BinaryExpression":
      return exactOperators.has(node.operator) && ![node.left, node.right].some(isNothing)
        ? all([node.left, node.right])
        : [];
    case "LogicalExpression":
      return all(
        node.operator === "&&" && !givesAnswer(node.left) ? [node.right] : [node.left, node.right],
      );
    case "UnaryExpression":
      return node.operator === "-" ? all([node.argument]) : [];
    case "ConditionalExpression":
      return all([node.consequent, node.alternate]);
    default:
      return all(childrenOf(context, node));
  }
}

function readsSize(context: Context, start: Step): boolean {
  const seen = new Map<ESTree.Node, Set<string>>();
  const open = [start];
  for (let step = open.pop(); step; step = open.pop()) {
    const { node, path } = step;
    const before = seen.get(node) ?? new Set();
    const key = path.join(".");
    if (before.has(key) || path.length > longestPathOfARecursion) continue;
    seen.set(node, before.add(key));
    if (node.type === "CallExpression" && boxReads.has(memberName(node.callee) ?? "")) {
      const [first] = withoutItems(path);
      if (first === undefined || sizes.has(first)) return true;
      continue;
    }
    open.push(...stepsFrom(context, step));
  }
  return false;
}

function comparedBy(matcher: ESTree.Node): ESTree.Node | undefined {
  let chain = matcher;
  while (chain.type === "MemberExpression") chain = chain.object;
  if (chain.type !== "CallExpression") return undefined;
  const { callee } = chain;
  const maker = callee.type === "MemberExpression" ? callee.object : callee;
  return maker.type === "Identifier" && maker.name === "expect" ? chain.arguments[0] : undefined;
}

function pathsCompared(expected: ESTree.Node): string[][] {
  if (isNothing(expected)) return [];
  if (expected.type === "CallExpression") {
    const matcher = memberName(expected.callee) ?? "";
    const [part] = expected.arguments;
    if (loosens.has(matcher)) return [];
    if (matcher === "objectContaining" && part) return pathsCompared(part);
  }
  if (expected.type === "ArrayExpression") {
    return expected.elements.flatMap((element, at) =>
      element === null || element.type === "SpreadElement"
        ? [[]]
        : pathsCompared(element).map((path) => [String(at), ...path]),
    );
  }
  if (expected.type !== "ObjectExpression") return [[]];
  return expected.properties.flatMap((property) => {
    const key = keyName(property);
    if (property.type !== "Property" || key === undefined) return [[]];
    return pathsCompared(property.value).map((path) => [key, ...path]);
  });
}

export const rule = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        if (!exactMatchers.has(memberName(node.callee) ?? "")) return;
        const compared = comparedBy(node.callee);
        const expected = node.arguments[0];
        if (!compared || !expected) return;
        const steps = [
          ...pathsCompared(expected).map((path) => ({ node: compared, path })),
          { node: expected, path: [] },
        ];
        if (steps.some((step) => readsSize(context, step))) context.report({ node, message });
      },
    };
  },
});
