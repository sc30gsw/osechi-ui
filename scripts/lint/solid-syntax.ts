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

export const setterMakers: ReadonlySet<string> = new Set([
  "createSignal",
  "createOptimistic",
  "createStore",
  "createOptimisticStore",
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

export function enclosingFunction(node: ESTree.Node): Func | undefined {
  for (let up: ESTree.Node | null = node.parent; up; up = up.parent) {
    if (isFunction(up)) return up;
  }
  return undefined;
}

export function solidCallIn(
  context: Context,
  call: ESTree.CallExpression,
  makers: ReadonlySet<string>,
): string | undefined {
  const name = solidCallOf(context, call);
  return name !== undefined && makers.has(name) ? name : undefined;
}

export function setterBindingOf(
  context: Context,
  identifier: ESTree.IdentifierReference,
): string | undefined {
  const definition = bindingOf(context, identifier, identifier.name)?.defs[0];
  const declarator = definition?.node;
  if (definition?.type !== "Variable" || declarator?.type !== "VariableDeclarator") {
    return undefined;
  }
  const { id, init } = declarator;
  const setter = id.type === "ArrayPattern" ? id.elements[1] : undefined;
  if (setter?.type !== "Identifier" || setter.name !== identifier.name) return undefined;
  const made = init?.type === "CallExpression" && solidCallIn(context, init, setterMakers);
  return made ? identifier.name : undefined;
}

const effectFunctionPositions: ReadonlyMap<string, number> = new Map([
  ["createEffect", 1],
  ["createRenderEffect", 1],
  ["createTrackedEffect", 0],
]);

export function effectFunctionOf(
  context: Context,
  call: ESTree.CallExpression,
): { name: string; fn: ESTree.Argument | undefined } | undefined {
  const name = solidCallIn(context, call, new Set(effectFunctionPositions.keys()));
  const position = name === undefined ? undefined : effectFunctionPositions.get(name);
  return name !== undefined && position !== undefined
    ? { name, fn: call.arguments[position] }
    : undefined;
}

export function effectOf(context: Context, node: Func): string | undefined {
  const { parent } = node;
  if (parent.type === "CallExpression") {
    const effect = effectFunctionOf(context, parent);
    return effect?.fn === node ? effect.name : undefined;
  }
  const bundle = parent.type === "Property" ? parent.parent : undefined;
  const call = bundle?.parent;
  if (
    parent.type !== "Property" ||
    parent.value !== node ||
    parent.computed ||
    parent.key.type !== "Identifier" ||
    parent.key.name !== "effect" ||
    call?.type !== "CallExpression"
  ) {
    return undefined;
  }
  const effect = effectFunctionOf(context, call);
  return effect && effect.fn === bundle ? effect.name : undefined;
}

function nameOf(node: Func): string | undefined {
  if ((node.type === "FunctionDeclaration" || node.type === "FunctionExpression") && node.id) {
    return node.id.name;
  }
  const { parent } = node;
  return parent.type === "VariableDeclarator" && parent.id.type === "Identifier"
    ? parent.id.name
    : undefined;
}

export function isComponent(node: Func): boolean {
  return node.params.length > 0 && /^[A-Z]/.test(nameOf(node) ?? "");
}
