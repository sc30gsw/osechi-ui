import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { propertiesOf, propertyNamed, written, writtenText } from "#/scripts/lint/written-text.ts";

export const noTapHighlight = defineRule({
  create(context) {
    const isTheCursorToken = (value: ESTree.Node): boolean => {
      const token = written(context, value);
      return (
        token.type === "MemberExpression" &&
        token.computed &&
        writtenText(context, token.property) === "--osechi-cursor-type"
      );
    };
    const isEverAPointer = (value: ESTree.Node): boolean =>
      writtenText(context, value) === "pointer" ||
      isTheCursorToken(value) ||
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
