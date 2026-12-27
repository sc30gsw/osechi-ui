import { defineRule } from "vite-plus/lint/plugins";
import type { Context, ESTree } from "vite-plus/lint/plugins";
import { solidCallIn } from "#/scripts/lint/solid-syntax.ts";

const derivedMakers: ReadonlySet<string> = new Set([
  "createMemo",
  "createSignal",
  "createOptimistic",
]);

type InlineFunction = ESTree.ArrowFunctionExpression | ESTree.Function;

function isInlineFunction(node: ESTree.Node | undefined): node is InlineFunction {
  return node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";
}

function inlineEqualsOf(call: ESTree.CallExpression): InlineFunction | undefined {
  const options = call.arguments[1];
  if (options?.type !== "ObjectExpression") return undefined;
  for (const property of options.properties) {
    if (
      property.type === "Property" &&
      property.key.type === "Identifier" &&
      property.key.name === "equals" &&
      isInlineFunction(property.value)
    ) {
      return property.value;
    }
  }
  return undefined;
}

function fieldReadOf(context: Context, equals: InlineFunction): ESTree.Node | undefined {
  const taken = equals.params.find(
    ({ type }) => type === "ObjectPattern" || type === "ArrayPattern",
  );
  if (taken) return taken;
  return context.sourceCode
    .getDeclaredVariables(equals)
    .flatMap(({ references }) => references)
    .map(({ identifier }) => identifier as ESTree.Node)
    .find(
      (identifier) =>
        identifier.parent?.type === "MemberExpression" &&
        identifier.parent.object === identifier &&
        !identifier.parent.optional,
    );
}

export const noPartialEquals = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const maker = solidCallIn(context, node, derivedMakers);
        const equals = maker === undefined ? undefined : inlineEqualsOf(node);
        if (!equals || (maker !== "createMemo" && !isInlineFunction(node.arguments[0]))) return;
        const read = fieldReadOf(context, equals);
        if (!read) return;
        context.report({
          node: read,
          message: `Solid calls equals with undefined for a ${maker} that never had a value, and a throw there loses what an action just saved. Return the value held before from the compute when nothing changed, as in createMemo((before) => …), or give a named function that takes undefined.`,
        });
      },
    };
  },
});
