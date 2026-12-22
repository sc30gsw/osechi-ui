import { declarationsOf, ts } from "#/scripts/syntax.ts";
import { forbidOutside, isFromSolid } from "#/tests/support/primitive-rules/library.ts";

const policyModule = "internal-browser-value.ts";
const runEnd = { file: "internal-held-elements.ts", fn: "whenThisRunIsOver" };
const hydrationNames = ["ssrSource", "from"];

export const hydrationPolicyRule = forbidOutside({
  description: `only ${policyModule} refers to Solid's ssrSource option or its from, but ${runEnd.fn} in ${runEnd.file}, which reads no value`,
  homes: () => [{ file: policyModule }, runEnd],
  find: (library, node) =>
    (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isComputedPropertyName(node)) &&
    !ts.isImportSpecifier(node.parent) &&
    declarationsOf(library.compiled, node).some((declaration) =>
      isFromSolid(declaration, hydrationNames),
    ),
  advice: `only ${policyModule} decides what the server and hydration read. Build the value on createBrowserValue, or a browser-only memo on createBrowserMemo.`,
});
