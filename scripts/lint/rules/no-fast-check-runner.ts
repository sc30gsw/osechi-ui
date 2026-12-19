import { type Context, defineRule, type ESTree, type Scope } from "vite-plus/lint/plugins";
import { fastCheckName, fastCheckRunners } from "#/scripts/lint/fast-check-runners.ts";

const runners: ReadonlySet<string> = new Set(fastCheckRunners);
const useTheWrapper =
  "Run a property with assertProperty from tests/support/properties.ts, which gives it the time limit of the test that runs it and makes a failure report its seed, path and counterexample.";

function nameOfKey(key: ESTree.Node, computed = false): string | undefined {
  if (key.type === "Identifier" && !computed) return key.name;
  return key.type === "Literal" && typeof key.value === "string" ? key.value : undefined;
}

function isNamespaceOfFastCheck(context: Context, identifier: ESTree.Node): boolean {
  if (identifier.type !== "Identifier") return false;
  let scope: Scope | null = context.sourceCode.getScope(identifier);
  while (scope) {
    const variable = scope.set.get(identifier.name);
    if (variable) {
      const definition = variable.defs[0];
      const declaration = definition?.parent;
      return (
        definition?.node.type === "ImportNamespaceSpecifier" &&
        declaration?.type === "ImportDeclaration" &&
        declaration.source.value === fastCheckName &&
        declaration.importKind !== "type"
      );
    }
    scope = scope.upper;
  }
  return false;
}

export const noFastCheckRunner = defineRule({
  create(context) {
    const refuse = (node: ESTree.Node, name: string) =>
      context.report({
        node,
        message: `${fastCheckName}'s ${name} is one of its runners. ${useTheWrapper}`,
      });
    const refuseRunner = (node: ESTree.Node, name: string | undefined) => {
      if (name !== undefined && runners.has(name)) refuse(node, name);
    };
    return {
      ImportDeclaration(node) {
        if (node.source.value !== fastCheckName || node.importKind === "type") return;
        for (const specifier of node.specifiers) {
          if (specifier.type !== "ImportSpecifier" || specifier.importKind === "type") continue;
          refuseRunner(specifier, nameOfKey(specifier.imported));
        }
      },
      ExportAllDeclaration(node) {
        if (node.source.value !== fastCheckName) return;
        context.report({
          node,
          message: `Re-exporting all of ${fastCheckName} re-exports its runners. ${useTheWrapper}`,
        });
      },
      ExportNamedDeclaration(node) {
        if (node.source?.value !== fastCheckName) return;
        for (const specifier of node.specifiers)
          refuseRunner(specifier, nameOfKey(specifier.local));
      },
      MemberExpression(node) {
        if (!isNamespaceOfFastCheck(context, node.object)) return;
        refuseRunner(node, nameOfKey(node.property, node.computed));
      },
      VariableDeclarator(node) {
        if (node.id.type !== "ObjectPattern" || !node.init) return;
        if (!isNamespaceOfFastCheck(context, node.init)) return;
        for (const property of node.id.properties) {
          if (property.type === "Property") {
            refuseRunner(property, nameOfKey(property.key, property.computed));
          }
        }
      },
    };
  },
});
