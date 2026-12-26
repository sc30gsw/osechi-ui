import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { keyText, propertiesOf, writtenText } from "#/scripts/lint/written-text.ts";

export const noTapHighlight = defineRule({
  create(context) {
    const isEverAPointer = (value: ESTree.Node): boolean =>
      writtenText(context, value) === "pointer" ||
      propertiesOf(context, value).some((property) => isEverAPointer(property.value));
    return {
      ObjectExpression(node) {
        const properties = propertiesOf(context, node);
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
