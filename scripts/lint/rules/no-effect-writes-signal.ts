import { defineRule } from "vite-plus/lint/plugins";
import {
  effectFunctionOf,
  effectOf,
  enclosingFunction,
  isSetter,
} from "#/scripts/lint/solid-syntax.ts";

function message(setter: string, effect: string): string {
  return `${setter} writes state in the function that ${effect} runs after the batch has landed, so every reader of it shows a stale frame. Derive the value, use createSignal(() => ...), or write it in a callback the effect registers.`;
}

export const noEffectWritesSignal = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        const effect = effectFunctionOf(context, node);
        const given = effect?.fn;
        if (effect && given?.type === "Identifier" && isSetter(context, given)) {
          context.report({ node: given, message: message(given.name, effect.name) });
        }
        const host = enclosingFunction(node);
        const running = host && effectOf(context, host);
        if (running === undefined || node.callee.type !== "Identifier") return;
        if (!isSetter(context, node.callee)) return;
        context.report({ node, message: message(node.callee.name, running) });
      },
    };
  },
});
