import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { atModuleScope } from "#/scripts/lint/solid-syntax.ts";

function hasJsxAncestor(node: ESTree.Node): boolean {
  for (let up: ESTree.Node | null = node.parent; up; up = up.parent) {
    if (up.type === "JSXElement" || up.type === "JSXFragment") return true;
  }
  return false;
}

const message =
  "JSX at module scope creates one DOM node shared by every render and outside the hydration context. Return it from a function instead.";

export const noModuleScopeJsx = defineRule({
  create(context) {
    const check = (node: ESTree.JSXElement | ESTree.JSXFragment) => {
      if (hasJsxAncestor(node)) return;
      if (!atModuleScope(context, node)) return;
      context.report({ node, message });
    };
    return {
      JSXElement: check,
      JSXFragment: check,
    };
  },
});
