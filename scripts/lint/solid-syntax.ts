import type { Context, ESTree, Scope, Variable } from "vite-plus/lint/plugins";

const solidModule = "solid-js";

export const reactiveStateMakers: ReadonlySet<string> = new Set([
  "createSignal",
  "createStore",
  "createMemo",
  "createProjection",
  "createOptimistic",
  "createOptimisticStore",
  "createDeferred",
  "createEffect",
  "createRenderEffect",
  "createTrackedEffect",
  "createReaction",
  "from",
  "mapArray",
  "repeat",
]);

type Func = ESTree.Function | ESTree.ArrowFunctionExpression;

function isFunction(node: ESTree.Node): node is Func {
  return (
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression"
  );
}

function bindingOf(context: Context, node: ESTree.Node, name: string): Variable | undefined {
  let scope: Scope | null = context.sourceCode.getScope(node);
  while (scope) {
    const variable = scope.set.get(name);
    if (variable) return variable;
    scope = scope.upper;
  }
  return undefined;
}

function importedName(imported: ESTree.ModuleExportName): string {
  return imported.type === "Identifier" ? imported.name : imported.value;
}

function solidImportOf(context: Context, node: ESTree.Node, name: string): ESTree.Node | undefined {
  const definition = bindingOf(context, node, name)?.defs[0];
  const declaration = definition?.parent;
  if (declaration?.type !== "ImportDeclaration" || declaration.source.value !== solidModule) {
    return undefined;
  }
  return definition?.node;
}

export function solidCallOf(context: Context, call: ESTree.CallExpression): string | undefined {
  const { callee } = call;
  if (callee.type === "Identifier") {
    const specifier = solidImportOf(context, call, callee.name);
    return specifier?.type === "ImportSpecifier" ? importedName(specifier.imported) : undefined;
  }
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.object.type === "Identifier" &&
    callee.property.type === "Identifier"
  ) {
    const specifier = solidImportOf(context, call, callee.object.name);
    return specifier?.type === "ImportNamespaceSpecifier" ? callee.property.name : undefined;
  }
  return undefined;
}

function isRootCallback(context: Context, node: Func): boolean {
  const { parent } = node;
  return (
    parent.type === "CallExpression" &&
    parent.arguments[0] === node &&
    solidCallOf(context, parent) === "createRoot"
  );
}

export function atModuleScope(context: Context, node: ESTree.Node): boolean {
  for (let up: ESTree.Node | null = node.parent; up; up = up.parent) {
    if (isFunction(up) && !isRootCallback(context, up)) return false;
    if ((up.type === "PropertyDefinition" || up.type === "AccessorProperty") && !up.static) {
      return false;
    }
  }
  return true;
}
