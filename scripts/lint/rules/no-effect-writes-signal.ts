import { defineRule } from "vite-plus/lint/plugins";
import { effectOf, enclosingFunction, setterNameOf } from "#/scripts/lint/solid-syntax.ts";

export const noEffectWritesSignal = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const setter = setterNameOf(context, node);
        if (setter === undefined) return;
        const host = enclosingFunction(node);
        const effect = host && effectOf(context, host);
        if (effect === undefined) return;
        context.report({
          node,
          message: `${setter} writes state in the function that ${effect} runs after the batch has landed, so every reader of it shows a stale frame. Derive the value, use createSignal(() => ...), or write it in a callback the effect registers.`,
        });
      },
    };
  },
});
