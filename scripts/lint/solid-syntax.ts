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

export type Func = ESTree.Function | ESTree.ArrowFunctionExpression;

export function isFunction(node: ESTree.Node): node is Func {
  return (
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression"
  );
}

export function bindingOf(context: Context, node: ESTree.Node, name: string): Variable | undefined {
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

function solidCallOf(context: Context, call: ESTree.CallExpression): string | undefined {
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

export function globalReferences(
  context: Context,
  names: ReadonlySet<string>,
): Scope["references"] {
  const { globalScope } = context.sourceCode.scopeManager;
  const unresolved = globalScope?.through ?? [];
  const builtin = [...names].flatMap((name) => {
    const variable = globalScope?.set.get(name);
    return variable !== undefined && variable.defs.length === 0 ? variable.references : [];
  });
  return [...unresolved, ...builtin]
    .filter(({ identifier }) => names.has(identifier.name))
    .toSorted((left, right) => left.identifier.range[0] - right.identifier.range[0]);
}

export function isTypeQueryOperand(identifier: ESTree.Node): boolean {
  let up = identifier.parent;
  while (up?.type === "TSQualifiedName") up = up.parent;
  return up?.type === "TSTypeQuery";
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

export function isSetter(
  context: Context,
  identifier: Extract<ESTree.Node, { type: "Identifier" }>,
): boolean {
  const definition = bindingOf(context, identifier, identifier.name)?.defs[0];
  const declarator = definition?.node;
  if (definition?.type !== "Variable" || declarator?.type !== "VariableDeclarator") {
    return false;
  }
  const { id, init } = declarator;
  const setter = id.type === "ArrayPattern" ? id.elements[1] : undefined;
  if (setter?.type !== "Identifier" || setter.name !== identifier.name) return false;
  return init?.type === "CallExpression" && solidCallIn(context, init, setterMakers) !== undefined;
}

const effectFunctionPositions: ReadonlyMap<string, number> = new Map([
  ["createEffect", 1],
  ["createRenderEffect", 1],
  ["createTrackedEffect", 0],
]);

function keyIsEffect(key: ESTree.PropertyKey): boolean {
  return key.type === "Identifier"
    ? key.name === "effect"
    : key.type === "Literal" && key.value === "effect";
}

function bundledEffect(bundle: ESTree.ObjectExpression): ESTree.Node | undefined {
  for (const property of bundle.properties) {
    if (
      property.type === "Property" &&
      (!property.computed || property.key.type === "Literal") &&
      keyIsEffect(property.key)
    ) {
      return property.value;
    }
  }
  return undefined;
}

export function effectFunctionOf(
  context: Context,
  call: ESTree.CallExpression,
): { name: string; fn: ESTree.Node | undefined } | undefined {
  const name = solidCallOf(context, call);
  const position = name === undefined ? undefined : effectFunctionPositions.get(name);
  if (name === undefined || position === undefined) return undefined;
  const argument = call.arguments[position];
  return { name, fn: argument?.type === "ObjectExpression" ? bundledEffect(argument) : argument };
}

export function effectOf(context: Context, node: Func): string | undefined {
  const { parent } = node;
  const call = parent.type === "Property" ? parent.parent.parent : parent;
  if (call?.type !== "CallExpression") return undefined;
  const effect = effectFunctionOf(context, call);
  return effect?.fn === node ? effect.name : undefined;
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

export function componentOf(node: ESTree.Node): Func | undefined {
  const host = enclosingFunction(node);
  return host !== undefined && /^[A-Z].*[a-z0-9]/.test(nameOf(host) ?? "") ? host : undefined;
}
