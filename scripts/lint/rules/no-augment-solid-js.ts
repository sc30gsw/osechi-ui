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
          message: `Do not augment ${id.value}. Give the type a name of its own and export it.`,
        });
      },
    };
  },
});
