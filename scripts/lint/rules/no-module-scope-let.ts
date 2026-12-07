import { defineRule } from "vite-plus/lint/plugins";

const writeScopes: ReadonlySet<string> = new Set(["function", "class-field-initializer"]);

export const noModuleScopeLet = defineRule({
  create(context) {
    return {
      VariableDeclaration(node) {
        if (node.kind !== "let") return;
        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          if (variable.scope.type !== "module") continue;
          for (const reference of variable.references) {
            if (reference.init || !reference.isWrite()) continue;
            if (!writeScopes.has(reference.from.variableScope.type)) continue;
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
