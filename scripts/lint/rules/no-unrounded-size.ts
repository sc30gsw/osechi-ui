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
const keepsItsItems: ReadonlySet<string> = new Set(["filter", "find", "sort", "toSorted"]);
const givesBackItsArguments: ReadonlySet<string> = new Set(["Promise", "Math", "Object", "Array"]);
const exactOperators: ReadonlySet<string> = new Set(["+", "-", "*", "/", "===", "!=="]);
const deepestPath = 8;

const message =
  "Firefox gives an element's box as single-precision numbers, so a 32 px button far down the page can read 32.00001525878906. Read the size with `sizeOf` of apps/playground/tests/support/size-of.ts, round it to hundredths with `Math.round(size * 100) / 100`, or compare it with `toBeCloseTo`.";

type Step = { readonly node: ESTree.Node; readonly path: readonly string[] };

function memberName(node: ESTree.Node): string | undefined {
  return node.type === "MemberExpression" && !node.computed && node.property.type === "Identifier"
    ? node.property.name
    : undefined;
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

function namesTakenBy(name: ESTree.Node | undefined): string[] {
  const names: string[] = [];
  for (let up = name?.parent; up && up.type !== "VariableDeclarator" && !isFunction(up);) {
    const key = keyName(up);
    if (key !== undefined) names.unshift(key);
    up = up.parent;
  }
  return names;
}

function isNothing(node: ESTree.Node): boolean {
  return (
    (node.type === "Literal" && node.value === null) ||
    (node.type === "Identifier" && node.name === "undefined")
  );
}

function givesFunction(context: Context, node: ESTree.Node): boolean {
  if (node.type !== "Identifier") return isFunction(node);
  const definition = bindingOf(context, node, node.name)?.defs[0];
  if (definition?.type === "ImportBinding") return true;
  const origin = definition?.type === "Parameter" ? undefined : definition?.node;
  if (!origin) return false;
  return isFunction(origin.type === "VariableDeclarator" ? (origin.init ?? origin) : origin);
}

function originOf(context: Context, { node, path }: Step): Step[] {
  if (node.type !== "Identifier") return [];
  const definition = bindingOf(context, node, node.name)?.defs[0];
  const origin = definition?.node;
  const taken = [...namesTakenBy(definition?.name), ...path];
  if (origin?.type === "VariableDeclarator") {
    return origin.init ? [{ node: origin.init, path: taken }] : [];
  }
  if (!origin || !isFunction(origin)) return [];
  if (definition?.type !== "Parameter") return [{ node: origin, path }];
  const call = origin.parent;
  return call?.type === "CallExpression" && call.callee.type === "MemberExpression"
    ? [{ node: call.callee.object, path: taken }]
    : [];
}

function stepsFrom(context: Context, step: Step): Step[] {
  const { node, path } = step;
  const all = (nodes: readonly ESTree.Node[]) => nodes.map((next) => ({ node: next, path }));
  if (isFunction(node)) return all(resultsOf(context, node));
  switch (node.type) {
    case "Identifier":
      return originOf(context, step);
    case "MemberExpression": {
      const name = memberName(node);
      if (name === "length") return [];
      return [{ node: node.object, path: name === undefined ? path : [name, ...path] }];
    }
    case "CallExpression": {
      const name = memberName(node.callee);
      const takesTheNumberAway = [node.callee, ...node.arguments].some((callee) =>
        withoutTheNumber.has(memberName(callee) ?? ""),
      );
      if (takesTheNumberAway) return [];
      const made = node.arguments.filter((argument) => givesFunction(context, argument));
      if (made.length > 0 && !keepsItsItems.has(name ?? "")) return all(made);
      if (node.callee.type !== "MemberExpression") return all([node.callee]);
      const { object } = node.callee;
      return object.type === "Identifier" && givesBackItsArguments.has(object.name)
        ? all(node.arguments)
        : all([object]);
    }
    case "ObjectExpression": {
      const [wanted, ...rest] = path;
      const own = node.properties.filter((property) => keyName(property) === wanted);
      return wanted === undefined || own.length === 0
        ? all(node.properties)
        : own.flatMap((property) =>
            property.type === "Property" ? [{ node: property.value, path: rest }] : [],
          );
    }
    case "Property":
      return path.length === 0 ? all([node.value]) : [];
    case "BinaryExpression":
      return exactOperators.has(node.operator) && ![node.left, node.right].some(isNothing)
        ? all([node.left, node.right])
        : [];
    case "LogicalExpression":
      return all(node.operator === "&&" ? [node.right] : [node.left, node.right]);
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
    if (before.has(key) || path.length > deepestPath) continue;
    seen.set(node, before.add(key));
    if (node.type === "CallExpression" && boxReads.has(memberName(node.callee) ?? "")) {
      const [first] = path;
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
  if (expected.type === "CallExpression" && memberName(expected.callee) === "closeTo") return [];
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
