import { type Context, defineRule, type ESTree } from "vite-plus/lint/plugins";
import { bindingOf } from "#/scripts/lint/solid-syntax.ts";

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
  "some",
  "every",
  "includes",
]);
const keepsItsItems: ReadonlySet<string> = new Set(["filter", "find"]);
const givesBackItsArguments: ReadonlySet<string> = new Set(["Promise", "Math", "Object", "Array"]);
const arithmetic: ReadonlySet<string> = new Set(["+", "-", "*", "/"]);

const message =
  "Firefox gives an element's box as single-precision numbers, so a 32 px button far down the page can read 32.00001525878906. Read the size with `sizeOf` of apps/playground/tests/support/size-of.ts, round it to hundredths with `Math.round(size * 100) / 100`, or compare it with `toBeCloseTo`.";

type Func = ESTree.Function | ESTree.ArrowFunctionExpression;
type Step = { readonly node: ESTree.Node; readonly wanted: string | undefined };

function isFunction(node: ESTree.Node): node is Func {
  return (
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression"
  );
}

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

function nameTakenBy(name: ESTree.Node | undefined): string | undefined {
  for (let up = name?.parent; up; up = up.parent) {
    if (up.type === "Property") return keyName(up);
    if (up.type !== "AssignmentPattern") return undefined;
  }
  return undefined;
}

function namesFunction(context: Context, node: ESTree.Node): boolean {
  if (node.type !== "Identifier") return false;
  const definition = bindingOf(context, node, node.name)?.defs[0];
  const origin = definition?.node;
  if (definition?.type === "Parameter" || !origin) return false;
  return isFunction(origin.type === "VariableDeclarator" ? (origin.init ?? origin) : origin);
}

function originOf(context: Context, { node, wanted }: Step): Step[] {
  if (node.type !== "Identifier") return [];
  const definition = bindingOf(context, node, node.name)?.defs[0];
  const origin = definition?.node;
  const next = nameTakenBy(definition?.name) ?? wanted;
  if (origin?.type === "VariableDeclarator") {
    return origin.init ? [{ node: origin.init, wanted: next }] : [];
  }
  if (!origin || !isFunction(origin)) return [];
  if (definition?.type !== "Parameter") return [{ node: origin, wanted }];
  const call = origin.parent;
  return call?.type === "CallExpression" && call.callee.type === "MemberExpression"
    ? [{ node: call.callee.object, wanted: next }]
    : [];
}

function stepsFrom(context: Context, step: Step): Step[] {
  const { node, wanted } = step;
  const all = (nodes: readonly ESTree.Node[]) => nodes.map((next) => ({ node: next, wanted }));
  if (isFunction(node)) return all(resultsOf(context, node));
  switch (node.type) {
    case "Identifier":
      return originOf(context, step);
    case "MemberExpression": {
      const name = memberName(node);
      return name === "length" ? [] : [{ node: node.object, wanted: name ?? wanted }];
    }
    case "CallExpression": {
      const name = memberName(node.callee);
      const takesTheNumberAway = [node.callee, ...node.arguments].some((callee) =>
        withoutTheNumber.has(memberName(callee) ?? ""),
      );
      if (takesTheNumberAway) return [];
      const made = node.arguments.filter(isFunction);
      if (made.length > 0 && !keepsItsItems.has(name ?? "")) return all(made);
      if (node.callee.type !== "MemberExpression") return all([node.callee]);
      const { object } = node.callee;
      const passedOn =
        object.type === "Identifier" && givesBackItsArguments.has(object.name)
          ? node.arguments
          : node.arguments.filter((argument) => namesFunction(context, argument));
      return all([object, ...passedOn]);
    }
    case "ObjectExpression": {
      const own = node.properties.filter((property) => keyName(property) === wanted);
      if (wanted === undefined || own.length === 0) return all(node.properties);
      return own.map((property) => ({ node: property, wanted: undefined }));
    }
    case "Property":
      return wanted === undefined ? all([node.value]) : [];
    case "BinaryExpression":
      return arithmetic.has(node.operator) ? all([node.left, node.right]) : [];
    case "UnaryExpression":
      return node.operator === "-" ? all([node.argument]) : [];
    case "ConditionalExpression":
      return all([node.consequent, node.alternate]);
    default:
      return all(childrenOf(context, node));
  }
}

function readsSize(context: Context, compared: ESTree.Node): boolean {
  const seen = new Map<ESTree.Node, Set<string | undefined>>();
  const open: Step[] = [{ node: compared, wanted: undefined }];
  for (let step = open.pop(); step; step = open.pop()) {
    const { node, wanted } = step;
    const before = seen.get(node) ?? new Set();
    if (before.has(wanted)) continue;
    seen.set(node, before.add(wanted));
    if (node.type === "CallExpression" && boxReads.has(memberName(node.callee) ?? "")) {
      if (wanted === undefined || sizes.has(wanted)) return true;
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

export const rule = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        if (!exactMatchers.has(memberName(node.callee) ?? "")) return;
        const compared = comparedBy(node.callee);
        if (compared && readsSize(context, compared)) context.report({ node: compared, message });
      },
    };
  },
});
