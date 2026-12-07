import type { ESTree } from "vite-plus/lint/plugins";

export const reactiveStateMakers: ReadonlySet<string> = new Set([
  "createSignal",
  "createStore",
  "createMemo",
  "createProjection",
  "createOptimistic",
  "createOptimisticStore",
  "createEffect",
  "createRenderEffect",
  "createTrackedEffect",
  "createReaction",
]);

export function calledName(node: ESTree.CallExpression): string | undefined {
  return node.callee.type === "Identifier" ? node.callee.name : undefined;
}

type Func = ESTree.Function | ESTree.ArrowFunctionExpression;

function isFunction(node: ESTree.Node): node is Func {
  return (
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression"
  );
}

function isRootCallback(node: Func): boolean {
  const { parent } = node;
  return (
    parent.type === "CallExpression" &&
    parent.arguments[0] === node &&
    calledName(parent) === "createRoot"
  );
}

export function enclosingFunction(node: ESTree.Node): Func | undefined {
  for (let up: ESTree.Node | null = node.parent; up; up = up.parent) {
    if (isFunction(up) && !isRootCallback(up)) return up;
  }
  return undefined;
}
