import { defineRule } from "vite-plus/lint/plugins";
import { atModuleScope } from "#/scripts/lint/solid-syntax.ts";

export const noModuleScopeLet = defineRule({
  create(context) {
    return {
      VariableDeclaration(node) {
        if (node.kind !== "let" || node.parent.type.startsWith("For")) return;
        if (!atModuleScope(context, node)) return;
        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          for (const reference of variable.references) {
            if (reference.init || !reference.isWrite()) continue;
            if (atModuleScope(context, reference.identifier)) continue;
            context.report({
              node: reference.identifier,
              message: `Module-level let ${variable.name} is reassigned in a function or an instance field, so every request a server renders shares its value. Keep it in a function that a provider calls, or in an object that function returns.`,
            });
          }
        }
      },
    };
  },
});
