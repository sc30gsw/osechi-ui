import { isAsConst, modifierFlags, outsideClosures, ts, unwrapped } from "#/scripts/syntax.ts";
import { at, type PrimitiveRule, type Rule } from "#/tests/support/primitive-rules/library.ts";

const callsAllowedAtModuleLevel = ["Symbol", "Object.freeze"];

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
    if (ts.isNewExpression(node) || ts.isRegularExpressionLiteral(node)) return true;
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

const moduleState: Rule = (library) =>
  library.modules.flatMap((module) =>
    module.source.statements
      .flatMap(stateDeclaredBy)
      .map(
        ([node, what]) =>
          `${at(module, node)}: ${what}. Module-level state is shared by every request on the server and every instance in the browser. Keep the state inside the primitive, and write a constant as a primitive value, Symbol(...), Object.freeze(...), createContext(null) or a literal with as const.`,
      ),
  );

export const moduleStateRule: PrimitiveRule = {
  description: "no module keeps state at module level",
  rule: moduleState,
};
