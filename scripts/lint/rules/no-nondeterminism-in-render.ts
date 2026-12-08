import { defineRule } from "vite-plus/lint/plugins";
import { atModuleScope, componentOf } from "#/scripts/lint/solid-syntax.ts";

const nondeterministic: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["Math", new Set(["random"])],
  ["Date", new Set(["now"])],
  ["performance", new Set(["now"])],
  ["crypto", new Set(["randomUUID"])],
]);

export const noNondeterminismInRender = defineRule({
  create(context) {
    return {
      "Program:exit"() {
        const globalScope = context.sourceCode.scopeManager.globalScope;
        const unresolved = globalScope?.through ?? [];
        const builtin = [...nondeterministic.keys()].flatMap((name) => {
          const variable = globalScope?.set.get(name);
          return variable !== undefined && variable.defs.length === 0 ? variable.references : [];
        });
        for (const reference of [...unresolved, ...builtin].toSorted(
          (left, right) => left.identifier.range[0] - right.identifier.range[0],
        )) {
          const { identifier } = reference;
          const members = nondeterministic.get(identifier.name);
          const access = identifier.parent;
          if (
            members === undefined ||
            access?.type !== "MemberExpression" ||
            access.object !== identifier ||
            access.computed ||
            access.property.type !== "Identifier" ||
            !members.has(access.property.name)
          ) {
            continue;
          }
          if (!atModuleScope(context, identifier) && !componentOf(identifier)) continue;
          context.report({
            node: access,
            message: `${identifier.name}.${access.property.name} gives the server and the browser two values, so a component body or a module that reads it renders differently while it hydrates. Take the value from a prop or a request, or read it in an effect function or an event handler.`,
          });
        }
      },
    };
  },
});
