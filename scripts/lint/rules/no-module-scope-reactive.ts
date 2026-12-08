import { defineRule } from "vite-plus/lint/plugins";
import { atModuleScope, reactiveStateMakers, solidCallIn } from "#/scripts/lint/solid-syntax.ts";

export const noModuleScopeReactive = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const name = solidCallIn(context, node, reactiveStateMakers);
        if (name === undefined) return;
        if (!atModuleScope(context, node)) return;
        context.report({
          node,
          message: `${name} at module scope makes one reactive object for every request a server renders. Create it in a function that a provider calls, and share it through createContext.`,
        });
      },
    };
  },
});
