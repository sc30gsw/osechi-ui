import { defineRule } from "vite-plus/lint/plugins";
import {
  enclosingFunction,
  isComponent,
  isTypeQueryOperand,
  setterMakers,
  solidCallIn,
} from "#/scripts/lint/solid-syntax.ts";

export const noPropSeededState = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const maker = solidCallIn(context, node, setterMakers);
        const seed = node.arguments[0];
        const component = enclosingFunction(node);
        if (maker === undefined || !seed || !component || !isComponent(component)) return;
        const [start, end] = seed.range;
        const read = context.sourceCode
          .getDeclaredVariables(component)
          .filter(({ defs }) => defs.some(({ type }) => type === "Parameter"))
          .flatMap(({ references }) => references)
          .find(({ identifier }) => {
            const [from, to] = identifier.range;
            return (
              from >= start &&
              to <= end &&
              enclosingFunction(identifier) === component &&
              !isTypeQueryOperand(identifier)
            );
          });
        if (!read) return;
        context.report({
          node: read.identifier,
          message: `${maker} copies ${read.identifier.name} once, so the copy stays behind when the prop changes. Pass a function, as in ${maker}(() => ${read.identifier.name}), so it resets with the prop.`,
        });
      },
    };
  },
});
