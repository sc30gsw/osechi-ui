import { defineRule } from "vite-plus/lint/plugins";

const solidModules = ["solid-js", "@solidjs/web"];

export const noAugmentSolidJs = defineRule({
  create(context) {
    return {
      TSModuleDeclaration(node) {
        const { id } = node;
        if (id.type !== "Literal" || typeof id.value !== "string") return;
        if (!solidModules.some((name) => id.value === name || id.value.startsWith(`${name}/`)))
          return;
        context.report({
          node: id,
          message: `Augmenting ${id.value} changes its types for every consumer of this library. Give the type a name of its own and export it.`,
        });
      },
    };
  },
});
