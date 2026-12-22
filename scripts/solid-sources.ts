import {
  descendants,
  importsOf,
  isCallTo,
  outsideClosures,
  staticPropertyName,
  ts,
  unwrapped,
} from "#/scripts/syntax.ts";

export type Source = { file: string; source: ts.SourceFile };

const conditionOperators: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
]);

function callsTo(
  sources: readonly Source[],
  name: string,
): { file: string; call: ts.CallExpression }[] {
  return sources.flatMap(({ file, source }) =>
    descendants(source)
      .filter((node): node is ts.CallExpression => isCallTo(node, name))
      .map((call) => ({ file, call })),
  );
}

function functionArguments(call: ts.CallExpression): (ts.ArrowFunction | ts.FunctionExpression)[] {
  return call.arguments
    .map(unwrapped)
    .filter((argument) => ts.isArrowFunction(argument) || ts.isFunctionExpression(argument));
}

function at(file: string, node: ts.Node): string {
  const source = node.getSourceFile();
  const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
  return `${file}:${line + 1}`;
}

function holderOf(call: ts.CallExpression): ts.Node {
  let holder = call.parent;
  while (ts.isExpression(holder) && unwrapped(holder) === call) holder = holder.parent;
  return holder;
}

function memoNamesIn(sources: readonly Source[]): Set<string> {
  return new Set(
    callsTo(sources, "createMemo").flatMap(({ call }) => {
      const holder = holderOf(call);
      const name = staticPropertyName(holder);
      return name !== undefined &&
        (ts.isVariableDeclaration(holder) || ts.isPropertyAssignment(holder))
        ? [name]
        : [];
    }),
  );
}

function readsPropsChildren(node: ts.Node): boolean {
  return (
    ts.isPropertyAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "props" &&
    node.name.text === "children"
  );
}

function testedOperand(node: ts.Node): ts.Expression | undefined {
  if (ts.isBinaryExpression(node) && conditionOperators.has(node.operatorToken.kind)) {
    return node.left;
  }
  if (ts.isConditionalExpression(node)) return node.condition;
  if (ts.isIfStatement(node)) return node.expression;
  return undefined;
}

function inATypeOf(node: ts.Node, condition: ts.Expression): boolean {
  for (let above = node.parent; above !== condition.parent; above = above.parent) {
    if (ts.isTypeNode(above)) return true;
  }
  return false;
}

function readsOnlyChildren(condition: ts.Expression): boolean {
  return [condition, ...descendants(condition)].every(
    (node) =>
      !ts.isCallExpression(node) &&
      (!ts.isIdentifier(node) ||
        node.text === "undefined" ||
        (ts.isPropertyAccessExpression(node.parent) && readsPropsChildren(node.parent)) ||
        inATypeOf(node, condition)),
  );
}

function negationsOff(expression: ts.Expression): ts.Expression {
  const read = unwrapped(expression);
  return ts.isPrefixUnaryExpression(read) && read.operator === ts.SyntaxKind.ExclamationToken
    ? negationsOff(read.operand)
    : read;
}

function readsAMemo(expression: ts.Expression, memos: ReadonlySet<string>): boolean {
  const read = negationsOff(expression);
  if (!ts.isCallExpression(read) || read.arguments.length > 0) return false;
  const callee = read.expression;
  const name = ts.isIdentifier(callee)
    ? callee.text
    : ts.isPropertyAccessExpression(callee)
      ? callee.name.text
      : undefined;
  return name !== undefined && memos.has(name);
}

export function childrenConditionProblems(sources: readonly Source[]): string[] {
  const memos = memoNamesIn(sources);
  return callsTo(sources, "children").flatMap(({ file, call }) =>
    functionArguments(call).flatMap((given) => {
      const read = outsideClosures(given.body);
      if (!read.some(readsPropsChildren)) return [];
      return read
        .map(testedOperand)
        .filter((tested): tested is ts.Expression => tested !== undefined)
        .filter((tested) => !readsOnlyChildren(tested) && !readsAMemo(tested, memos))
        .map(
          (tested) =>
            `${at(file, tested)}: the function given to children() reads props.children beside the condition \`${tested.getText()}\`, which is not a memo. Memoise the condition with createMemo and read the memo here, as <Show when> does.`,
        );
    }),
  );
}

function returnedBy(given: ts.ArrowFunction | ts.FunctionExpression): ts.Expression[] {
  if (ts.isExpression(given.body)) return [given.body];
  return outsideClosures(given.body).flatMap((node) =>
    ts.isReturnStatement(node) && node.expression !== undefined ? [node.expression] : [],
  );
}

export function mergeObjectLiteralProblems(sources: readonly Source[]): string[] {
  return callsTo(sources, "merge").flatMap(({ file, call }) =>
    functionArguments(call).flatMap((given) =>
      returnedBy(given)
        .filter((returned) => ts.isObjectLiteralExpression(unwrapped(returned)))
        .map(
          (returned) =>
            `${at(file, returned)}: the function given to merge() returns an object literal. Give merge the object itself, or getters on an object built once.`,
        ),
    ),
  );
}

const buttonModule = "packages/core/src/button-behaviour.ts";

const useTheButtonModule =
  "Take the button's behaviour from createButtonBehaviour and its attributes from buttonAttributes in #/src/button-behaviour.ts.";

const writesTheButtonType = (node: ts.Node) =>
  (ts.isPropertyAssignment(node) || ts.isJsxAttribute(node) || ts.isGetAccessorDeclaration(node)) &&
  staticPropertyName(node) === "type" &&
  descendants(node).some((held) => ts.isStringLiteralLikeNode(held) && held.text === "button");

export function handWrittenButtonProblems(sources: readonly Source[]): string[] {
  return sources
    .filter(({ file }) => file !== buttonModule)
    .flatMap(({ file, source }) => [
      ...importsOf(source)
        .filter(({ specifier }) => specifier === "#/src/headless.ts")
        .flatMap(({ names }) => names.filter(({ imported }) => imported === "button"))
        .map(({ node }) => `${at(file, node)}: imports the SDK's button. ${useTheButtonModule}`),
      ...descendants(source)
        .filter(writesTheButtonType)
        .map((node) => `${at(file, node)}: writes a button's type by hand. ${useTheButtonModule}`),
    ]);
}
