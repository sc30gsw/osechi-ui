import {
  isAsConst,
  modifierFlags,
  nameOf,
  outsideClosures,
  ts,
  unwrapped,
} from "#/scripts/syntax.ts";
import {
  at,
  type Library,
  type Module,
  type PrimitiveRule,
  type Rule,
} from "#/tests/support/primitive-rules/library.ts";
import { cacheList, type ModuleCache } from "#/tests/support/workspace.ts";

const freeze = "Object.freeze";
const callsAllowedAtModuleLevel = ["Symbol", freeze];
const keepsItsPlace = /[gy][a-z]*$/;

function isFrozenPattern(literal: ts.Node): boolean {
  const { parent } = literal;
  return (
    ts.isCallExpression(parent) &&
    parent.expression.getText() === freeze &&
    !keepsItsPlace.test(literal.getText())
  );
}

function givesAnEmptyContext(call: ts.CallExpression): boolean {
  const [initial, ...others] = call.arguments;
  return (
    call.expression.getText() === "createContext" &&
    initial?.kind === ts.SyntaxKind.NullKeyword &&
    others.length === 0
  );
}

function stateIn(initializer: ts.Expression): ts.Node[] {
  return outsideClosures(initializer).filter((node) => {
    if (ts.isRegularExpressionLiteral(node)) return !isFrozenPattern(node);
    if (ts.isNewExpression(node)) return true;
    if (ts.isTaggedTemplateExpression(node)) return true;
    return (
      ts.isCallExpression(node) &&
      !givesAnEmptyContext(node) &&
      !callsAllowedAtModuleLevel.includes(node.expression.getText())
    );
  });
}

type Found = [ts.Node, string];

function stateOfInitializer(initializer: ts.Expression): Found[] {
  const value = unwrapped(initializer);
  const isMutableLiteral =
    !isAsConst(initializer) &&
    (ts.isArrayLiteralExpression(value) || ts.isObjectLiteralExpression(value));
  return [
    ...(isMutableLiteral
      ? [[initializer, "a module-level array or object that is not as const"] satisfies Found]
      : []),
    ...stateIn(initializer).map((node): Found => [
      node,
      `${node.getText().split("\n")[0]} at module level`,
    ]),
  ];
}

function isStaticField(member: ts.Node): boolean {
  const isStatic =
    ts.isClassStaticBlockDeclaration(member) ||
    (modifierFlags(member) & ts.ModifierFlags.Static) !== 0;
  return isStatic && !ts.isMethodDeclaration(member);
}

function stateDeclaredBy(statement: ts.Statement): Found[] {
  if (ts.isVariableStatement(statement)) {
    const { declarationList } = statement;
    return [
      ...((declarationList.flags & ts.NodeFlags.Const) === 0
        ? [[statement, "a module-level let or var"] satisfies Found]
        : []),
      ...declarationList.declarations.flatMap(({ initializer }) =>
        initializer ? stateOfInitializer(initializer) : [],
      ),
    ];
  }
  if (ts.isClassDeclaration(statement)) {
    return statement.members
      .filter(isStaticField)
      .map((member): Found => [member, "a static class field"]);
  }
  return [];
}

function isConstantNamed(statement: ts.Statement, name: string): boolean {
  return (
    ts.isVariableStatement(statement) &&
    (statement.declarationList.flags & ts.NodeFlags.Const) !== 0 &&
    statement.declarationList.declarations.every((declaration) => nameOf(declaration) === name)
  );
}

function holdsCache(module: Module, statement: ts.Statement, cache: ModuleCache): boolean {
  return cache.file === module.file && isConstantNamed(statement, cache.name);
}

function cachesNowhere(library: Library): ModuleCache[] {
  return library.caches.filter(
    (cache) =>
      !library.modules.some((module) =>
        module.source.statements.some(
          (statement) =>
            holdsCache(module, statement, cache) && stateDeclaredBy(statement).length > 0,
        ),
      ),
  );
}

const moduleState: Rule = (library) => [
  ...library.modules.flatMap((module) =>
    module.source.statements
      .filter((statement) => !library.caches.some((cache) => holdsCache(module, statement, cache)))
      .flatMap(stateDeclaredBy)
      .map(
        ([node, what]) =>
          `${at(module, node)}: ${what}. Module-level state is shared by every request on the server and every instance in the browser. Keep the state inside the primitive, and write a constant as a primitive value, Symbol(...), Object.freeze(...), createContext(null) or a literal with as const.`,
      ),
  ),
  ...cachesNowhere(library).map(
    ({ file, name }) =>
      `${file}: ${cacheList} names ${name} here as a cache, but no module-level constant of that name holds state. Name the cache, or remove the entry.`,
  ),
];

export const moduleStateRule: PrimitiveRule = {
  description:
    "no module keeps state at module level but the caches its library names, each of which exists",
  rule: moduleState,
};
