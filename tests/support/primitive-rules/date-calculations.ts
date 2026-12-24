import { declarationsOf, memberDeclarations, nameOf, ts } from "#/scripts/syntax.ts";
import {
  forbidOutside,
  isDefaultLibraryDeclarationNamed,
  isInHome,
  type Library,
} from "#/tests/support/primitive-rules/library.ts";

const textReader = { file: "internal-values.ts", fn: "fromText" };

function isTheDateValue(library: Library, node: ts.Node): boolean {
  return (
    ts.isIdentifier(node) &&
    !ts.isTypeNode(node.parent) &&
    declarationsOf(library.compiled, node).some((found) =>
      isDefaultLibraryDeclarationNamed(found, ["Date"]),
    )
  );
}

function parsesText(node: ts.Node): boolean {
  const { parent } = node;
  return (
    ts.isPropertyAccessExpression(parent) &&
    parent.name.text === "parse" &&
    isInHome(node, textReader)
  );
}

function isAMemberOfADate(library: Library, node: ts.Node): boolean {
  return memberDeclarations(library.compiled, node).some(
    (found) =>
      found.parent !== undefined &&
      isDefaultLibraryDeclarationNamed(found.parent, ["Date"]) &&
      nameOf(found) !== "getTime",
  );
}

export const dateCalculationsRule = forbidOutside({
  description:
    "no source of the dates library calculates with Date: it reads getTime of a Date an app gives, and fromText in internal-values.ts parses text with Date.parse",
  find: (library, node) =>
    (isTheDateValue(library, node) && !parsesText(node)) || isAMemberOfADate(library, node),
  advice: "calculate with Temporal, through the functions in internal-temporal.ts.",
});
