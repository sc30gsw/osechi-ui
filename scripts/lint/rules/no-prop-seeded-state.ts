import { defineRule } from "vite-plus/lint/plugins";
import { enclosingFunction, isComponent, seedMakerOf } from "#/scripts/lint/solid-syntax.ts";

export const noPropSeededState = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const maker = seedMakerOf(context, node);
        const seed = node.arguments[0];
        const component = enclosingFunction(node);
        if (maker === undefined || !seed || !component || !isComponent(component)) return;
        const [start, end] = seed.range;
        for (const variable of context.sourceCode.getDeclaredVariables(component)) {
          for (const { identifier } of variable.references) {
            const [from, to] = identifier.range;
            if (from < start || to > end || enclosingFunction(identifier) !== component) continue;
            context.report({
              node: identifier,
              message: `${maker} copies ${identifier.name} once, so the copy stays behind when the prop changes. Pass a function, as in ${maker}(() => ${identifier.name}), so it resets with the prop.`,
            });
          }
        }
      },
    };
  },
});
