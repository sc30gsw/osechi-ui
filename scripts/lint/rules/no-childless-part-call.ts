import { defineRule } from "vite-plus/lint/plugins";

export const rule = defineRule({
  create(context) {
    return {
      JSXElement({ children, openingElement }) {
        const { name } = openingElement;
        if (children.length > 0 || name.type !== "JSXIdentifier") return;
        if (!/^[a-z]/.test(name.name)) return;
        for (const attribute of openingElement.attributes) {
          if (attribute.type !== "JSXSpreadAttribute") continue;
          const { argument } = attribute;
          if (argument.type !== "CallExpression" || argument.callee.type !== "Identifier") continue;
          if (!/part$/i.test(argument.callee.name)) continue;
          context.report({
            node: attribute,
            message:
              "Hold this part in a constant above the JSX and spread that. The browser reads the spread of an element without children twice and the server once, and each call makes hydration ids, so what follows on the page would stop working.",
          });
        }
      },
    };
  },
});
