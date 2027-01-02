import { defineRule } from "vite-plus/lint/plugins";

export const rule = defineRule({
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier" || node.name.name !== "button") return;
        context.report({
          node: node.name,
          message:
            "Build this button on UnstyledButton, Button or IconButton of @osechi/core, so that it takes the type, the focus ring, the touch look and the theme of the library's buttons.",
        });
      },
    };
  },
});
