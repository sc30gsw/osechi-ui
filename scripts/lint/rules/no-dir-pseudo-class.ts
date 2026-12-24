import { defineRule, type ESTree } from "vite-plus/lint/plugins";

const dirPseudoClass = /:dir\(/i;

export const noDirPseudoClass = defineRule({
  create(context) {
    const refuse = (node: ESTree.Node, text: string) => {
      if (!dirPseudoClass.test(text)) return;
      context.report({
        node,
        message:
          "Do not write :dir(). The minifier of an app rewrites it to a list of languages, so it stops following dir. Write `:where(${writingDirection.rightToLeft})`, from packages/core/src/writing-direction.stylex.ts.",
      });
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") refuse(node, node.value);
      },
      TemplateElement(node) {
        refuse(node, node.value.raw);
      },
    };
  },
});
