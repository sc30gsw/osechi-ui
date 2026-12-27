import {
  declarationsOf,
  isBrowserOnlyGlobal,
  reachedFrom,
  ts,
  unwrapped,
} from "#/scripts/syntax.ts";
import {
  browserOnlyRoles,
  exportedFunctions,
  hasRole,
  isFromSolid,
  type Library,
  located,
  type PrimitiveRule,
  publicModules,
  type Rule,
  stateCommandRole,
} from "#/tests/support/primitive-rules/library.ts";

const leftToCommandKinds = [stateCommandRole];

export function browserGlobalsReached(
  library: Library,
  roots: readonly ts.Node[],
  prune: (node: ts.Node) => boolean = () => false,
): ts.Identifier[] {
  return reachedFrom(library.compiled, roots, prune).nodes.filter((node) =>
    isBrowserOnlyGlobal(library.compiled, node),
  );
}

function isLeftOutOnTheServer(library: Library, node: ts.Node): boolean {
  const { parent } = node;
  const asksForTheServer = (condition: ts.Expression) =>
    declarationsOf(library.compiled, unwrapped(condition)).some((declaration) =>
      isFromSolid(declaration, ["isServer"]),
    );
  if (ts.isConditionalExpression(parent))
    return node === parent.whenFalse && asksForTheServer(parent.condition);
  return (
    ts.isBinaryExpression(parent) &&
    parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
    node === parent.right &&
    ts.isPrefixUnaryExpression(parent.left) &&
    parent.left.operator === ts.SyntaxKind.ExclamationToken &&
    asksForTheServer(parent.left.operand)
  );
}

const browserGlobalReads: Rule = (library) => {
  const roots = publicModules(library).flatMap((module) => exportedFunctions(module).all);
  const reads = browserGlobalsReached(
    library,
    roots,
    (node) =>
      isLeftOutOnTheServer(library, node) ||
      hasRole(library, node, browserOnlyRoles) ||
      hasRole(library, node, leftToCommandKinds),
  );
  return [...new Set(reads)].map(
    (node) =>
      `${located(node)}: ${node.text}: read a browser-only global only inside a function whose role is browser-only (${browserOnlyRoles.join(", ")}), which the server never runs.`,
  );
};

export const browserGlobalReadsRule: PrimitiveRule = {
  description:
    "what a public function runs on the server, through every function its implementation reaches, reads no global declared only in lib.dom",
  rule: browserGlobalReads,
};
