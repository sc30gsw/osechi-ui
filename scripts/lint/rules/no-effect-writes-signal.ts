import { defineRule } from "vite-plus/lint/plugins";
import {
  effectFunctionOf,
  effectOf,
  enclosingFunction,
  setterBindingOf,
} from "#/scripts/lint/solid-syntax.ts";

function message(setter: string, effect: string): string {
  return `${setter} writes state in the function that ${effect} runs after the batch has landed, so every reader of it shows a stale frame. Derive the value, use createSignal(() => ...), or write it in a callback the effect registers.`;
}

export const noEffectWritesSignal = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const effect = effectFunctionOf(context, node);
        if (effect?.fn?.type === "Identifier") {
          const setter = setterBindingOf(context, effect.fn);
          if (setter !== undefined)
            context.report({ node: effect.fn, message: message(setter, effect.name) });
        }
        if (node.callee.type !== "Identifier") return;
        const setter = setterBindingOf(context, node.callee);
        const host = enclosingFunction(node);
        const running = host && effectOf(context, host);
        if (setter === undefined || running === undefined) return;
        context.report({ node, message: message(setter, running) });
      },
    };
  },
});
