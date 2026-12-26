import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { keyText, writtenText } from "#/scripts/lint/written-text.ts";

export const noTapHighlight = defineRule({
  create(context) {
    const isEverAPointer = (value: ESTree.Node): boolean =>
      value.type === "ObjectExpression"
        ? value.properties.some(
            (property) => property.type === "Property" && isEverAPointer(property.value),
          )
        : writtenText(context, value) === "pointer";
    return {
      ObjectExpression(node) {
        const properties = node.properties.filter((property) => property.type === "Property");
        const cursor = properties.find((property) => keyText(context, property) === "cursor");
        if (cursor === undefined || !isEverAPointer(cursor.value)) return;
        const isClean = properties.some(
          (property) =>
            keyText(context, property) === "WebkitTapHighlightColor" &&
            writtenText(context, property.value) === "transparent",
        );
        if (isClean) return;
        context.report({
          node: cursor.key,
          message:
            'Write WebkitTapHighlightColor: "transparent" beside a cursor that is a pointer. Without it, a phone flashes a grey box over the part on each tap.',
        });
      },
    };
  },
});
