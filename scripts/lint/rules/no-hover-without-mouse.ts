import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { keyText } from "#/scripts/lint/written-text.ts";

const mouse = "@media (hover: hover)";

export const noHoverWithoutMouse = defineRule({
  create(context) {
    const isOnlyForAMouse = (value: ESTree.Node) =>
      value.type === "ObjectExpression" &&
      value.properties.length === 2 &&
      value.properties.every((property) => {
        if (property.type !== "Property") return false;
        const key = keyText(context, property);
        const isNull = property.value.type === "Literal" && property.value.value === null;
        return isNull ? key === "default" : key === mouse;
      });
    return {
      Property(node) {
        if (node.parent.type !== "ObjectExpression") return;
        if (!keyText(context, node).includes(":hover") || isOnlyForAMouse(node.value)) return;
        context.report({
          node: node.key,
          message: `Give this :hover the value { default: null, "${mouse}": … }. A touch screen keeps :hover on what was tapped after the finger lifts. Show a press with :active.`,
        });
      },
    };
  },
});
