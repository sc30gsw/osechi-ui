import { ts } from "#/scripts/syntax.ts";
import { forbidOutside } from "#/tests/support/primitive-rules/library.ts";

const loadingErrorHome = { file: "internal-access.ts", fn: "optionIfLoaded" };

export const instanceofChecksRule = forbidOutside({
  description: `no source uses instanceof but ${loadingErrorHome.fn} in ${loadingErrorHome.file}, which asks for Solid's own NotReadyError`,
  homes: () => [loadingErrorHome],
  find: (_library, node) =>
    ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.InstanceOfKeyword,
  advice:
    "a class from this window does not match a node or event from a frame's. Tell nodes and events apart with the checks in internal-node.ts.",
});
