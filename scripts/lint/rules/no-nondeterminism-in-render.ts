import { defineRule } from "vite-plus/lint/plugins";
import { atModuleScope, componentOf, globalReferences } from "#/scripts/lint/solid-syntax.ts";

const nondeterministicCalls: ReadonlySet<string> = new Set([
  "Math.random",
  "Date.now",
  "performance.now",
  "crypto.randomUUID",
]);
const objects: ReadonlySet<string> = new Set(
  [...nondeterministicCalls].map((call) => call.split(".")[0] ?? ""),
);

export const noNondeterminismInRender = defineRule({
  create(context) {
    return {
      "Program:exit"() {
        for (const { identifier } of globalReferences(context, objects)) {
          const access = identifier.parent;
          if (
            access?.type !== "MemberExpression" ||
            access.object !== identifier ||
            access.computed ||
            access.property.type !== "Identifier" ||
            access.parent?.type !== "CallExpression" ||
            access.parent.callee !== access
          ) {
            continue;
          }
          const call = `${identifier.name}.${access.property.name}`;
          if (!nondeterministicCalls.has(call)) continue;
          if (!atModuleScope(context, access) && !componentOf(access)) continue;
          context.report({
            node: access.parent,
            message: `${call}() gives the server and the browser two values, so a component body or a module that calls it renders differently while it hydrates. Take the value from a prop or a request, or call it in an effect function or an event handler.`,
          });
        }
      },
    };
  },
});
