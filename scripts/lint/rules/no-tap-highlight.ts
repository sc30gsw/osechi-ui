import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { propertiesOf, propertyNamed, writtenText } from "#/scripts/lint/written-text.ts";

export const noTapHighlight = defineRule({
  create(context) {
    const isEverAPointer = (value: ESTree.Node): boolean =>
      writtenText(context, value) === "pointer" ||
      propertiesOf(context, value).some((property) => isEverAPointer(property.value));
    return {
      ObjectExpression(node) {
        const cursor = propertyNamed(context, node, "cursor");
        if (cursor === undefined || !isEverAPointer(cursor.value)) return;
        const highlight = propertyNamed(context, node, "WebkitTapHighlightColor");
        if (highlight !== undefined && writtenText(context, highlight.value) === "transparent") {
          return;
        }
        context.report({
          node: cursor.key,
          message:
            'Write WebkitTapHighlightColor: "transparent" beside a cursor that is a pointer. Without it, a phone flashes a grey box over the part on each tap.',
        });
      },
    };
  },
});
