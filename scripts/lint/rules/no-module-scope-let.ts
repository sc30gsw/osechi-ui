import { defineRule } from "vite-plus/lint/plugins";

export const noModuleScopeLet = defineRule({
  create(context) {
    return {
      VariableDeclaration(node) {
        if (node.kind !== "let") return;
        const top =
          node.parent.type === "ExportNamedDeclaration" ? node.parent.parent : node.parent;
        if (top.type !== "Program") return;
        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          for (const reference of variable.references) {
            if (reference.init || !reference.isWrite()) continue;
            if (reference.from.variableScope.type !== "function") continue;
            context.report({
              node: reference.identifier,
              message: `Module-level let ${variable.name} is reassigned in a function, so every request a server renders shares its value. Keep it in a function that a provider calls, or in an object that function returns.`,
            });
          }
        }
      },
    };
  },
});
