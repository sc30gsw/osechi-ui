import type { ESTree } from "vite-plus/lint/plugins";
import { defineRule } from "vite-plus/lint/plugins";
import { atModuleScope, componentOf } from "#/scripts/lint/solid-syntax.ts";

const browserGlobals: ReadonlySet<string> = new Set([
  "window",
  "document",
  "localStorage",
  "sessionStorage",
  "navigator",
  "matchMedia",
  "getComputedStyle",
  "requestAnimationFrame",
  "IntersectionObserver",
  "ResizeObserver",
  "MutationObserver",
]);

function isTypeOrTypeofOperand(identifier: ESTree.Node): boolean {
  let up = identifier.parent;
  while (up?.type === "TSQualifiedName") up = up.parent;
  if (
    up?.type === "TSTypeQuery" ||
    up?.type === "TSTypeReference" ||
    up?.type === "TSInterfaceHeritage" ||
    up?.type === "TSClassImplements"
  ) {
    return true;
  }
  return up === identifier.parent && up?.type === "UnaryExpression" && up.operator === "typeof";
}

export const noBrowserGlobalInRender = defineRule({
  create(context) {
    return {
      "Program:exit"() {
        for (const reference of context.sourceCode.scopeManager.globalScope?.through ?? []) {
          const { identifier } = reference;
          if (!browserGlobals.has(identifier.name) || isTypeOrTypeofOperand(identifier)) continue;
          if (!atModuleScope(context, identifier) && !componentOf(identifier)) continue;
          context.report({
            node: identifier,
            message: `${identifier.name} is a browser global, so a component body or a module that reads it renders differently on the server and while it hydrates. Read it in an effect function, in onSettled, or in an event handler.`,
          });
        }
      },
    };
  },
});
