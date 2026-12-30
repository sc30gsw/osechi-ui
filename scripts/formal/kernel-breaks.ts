import { descendants, isInTypePosition, parseText, ts } from "#/scripts/syntax.ts";

export type KernelBreak = { readonly name: string; readonly source: string };

const swapped: ReadonlyMap<ts.SyntaxKind, string> = new Map([
  [ts.SyntaxKind.EqualsEqualsEqualsToken, "!=="],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, "==="],
  [ts.SyntaxKind.AmpersandAmpersandToken, "||"],
  [ts.SyntaxKind.BarBarToken, "&&"],
  [ts.SyntaxKind.QuestionQuestionToken, "&&"],
  [ts.SyntaxKind.PlusToken, "-"],
  [ts.SyntaxKind.MinusToken, "+"],
  [ts.SyntaxKind.LessThanToken, "<="],
  [ts.SyntaxKind.LessThanEqualsToken, "<"],
  [ts.SyntaxKind.GreaterThanToken, ">="],
  [ts.SyntaxKind.GreaterThanEqualsToken, ">"],
]);

function wordOf(node: ts.Node): string | undefined {
  return ts.isStringLiteral(node) &&
    !isInTypePosition(node) &&
    !ts.isImportDeclaration(node.parent) &&
    !ts.isExportDeclaration(node.parent)
    ? node.text
    : undefined;
}

function replacementsOf(node: ts.Node, words: readonly string[]): string[] {
  const word = wordOf(node);
  if (word !== undefined) {
    return words.filter((other) => other !== word).map((other) => JSON.stringify(other));
  }
  if (isInTypePosition(node)) return [];
  if (node.kind === ts.SyntaxKind.TrueKeyword) return ["false"];
  if (node.kind === ts.SyntaxKind.FalseKeyword) return ["true"];
  const other =
    ts.isBinaryExpression(node.parent) && node.parent.operatorToken === node
      ? swapped.get(node.kind)
      : undefined;
  return other === undefined ? [] : [other];
}

function isGivenField(node: ts.Node): boolean {
  return ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node);
}

function changedLists(node: ts.Node, listed: readonly string[], file: ts.SourceFile) {
  if (!ts.isArrayLiteralExpression(node)) return [];
  const items = node.elements.map((element) => element.getText(file));
  const written = (list: readonly string[]) => `[${list.join(", ")}]`;
  const added = [...listed.map((word) => JSON.stringify(word)), ...items];
  const longer = added.map((item) => [...items, item]);
  const shorter = items.map((_, left) => items.toSpliced(left, 1));
  const changed = [...longer, ...shorter, items.toReversed()].map(written);
  return [...new Set(changed)].filter((list) => list !== written(items));
}

export function breaksOf(source: string): KernelBreak[] {
  const file = parseText(source, ".ts");
  const nodes = descendants(file).filter((node) => node !== file);
  const words = [...new Set(nodes.flatMap((node) => wordOf(node) ?? []))];
  const listed = [
    ...new Set(
      nodes.flatMap((node) =>
        ts.isArrayLiteralExpression(node.parent) ? (wordOf(node) ?? []) : [],
      ),
    ),
  ];
  return nodes.flatMap((node) => {
    const start = node.getStart(file);
    const line = file.getLineAndCharacterOfPosition(start).line + 1;
    const withoutField = isGivenField(node)
      ? [
          {
            name: `line ${line}: ${node.getText(file)} is left out`,
            source: `${source.slice(0, start)}...{}${source.slice(node.getEnd())}`,
          },
        ]
      : [];
    return [
      ...withoutField,
      ...[...replacementsOf(node, words), ...changedLists(node, listed, file)].map((to) => ({
        name: `line ${line}: ${node.getText(file)} becomes ${to}`,
        source: source.slice(0, start) + to + source.slice(node.getEnd()),
      })),
    ];
  });
}
