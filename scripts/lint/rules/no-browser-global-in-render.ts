import { defineRule } from "vite-plus/lint/plugins";
import { atModuleScope, browserGlobals, isComponentBody } from "#/scripts/lint/solid-syntax.ts";

export const noBrowserGlobalInRender = defineRule({
  create(context) {
    return {
      "Program:exit"() {
        for (const { identifier } of context.sourceCode.scopeManager.globalScope?.through ?? []) {
          if (!browserGlobals.has(identifier.name)) continue;
          const { parent } = identifier;
          if (parent.type === "UnaryExpression" && parent.operator === "typeof") continue;
          if (!atModuleScope(context, identifier) && !isComponentBody(identifier)) continue;
          context.report({
            node: identifier,
            message: `${identifier.name} does not exist on the server, so a component body or a module that reads it fails there and renders differently while it hydrates. Read it in an effect function, in onSettled, or in an event handler.`,
          });
        }
      },
    };
  },
});
