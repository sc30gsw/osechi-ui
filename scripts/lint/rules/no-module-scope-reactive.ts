import { defineRule } from "vite-plus/lint/plugins";
import { calledName, enclosingFunction, reactiveStateMakers } from "#/scripts/lint/solid-syntax.ts";

export const noModuleScopeReactive = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const name = calledName(node);
        if (name === undefined || !reactiveStateMakers.has(name)) return;
        if (enclosingFunction(node) !== undefined) return;
        context.report({
          node,
          message: `${name} at module scope makes one reactive object for every request a server renders. Create it in a function that a provider calls, and share it through createContext.`,
        });
      },
    };
  },
});
