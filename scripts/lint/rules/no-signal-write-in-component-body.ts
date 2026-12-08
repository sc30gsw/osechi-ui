import { defineRule } from "vite-plus/lint/plugins";
import { isComponentBody, isSetter } from "#/scripts/lint/solid-syntax.ts";

export const noSignalWriteInComponentBody = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.type !== "Identifier" || !isSetter(context, node.callee)) return;
        if (!isComponentBody(node)) return;
        context.report({
          node,
          message: `${node.callee.name} writes state while the component renders, so the server warns that a write happened during render and a client render runs it again. Write it in an event handler, an action or an effect, or derive the value.`,
        });
      },
    };
  },
});
