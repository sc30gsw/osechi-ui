import { defineRule, type ESTree } from "vite-plus/lint/plugins";
import { globalReferences, isTypeQueryOperand } from "#/scripts/lint/solid-syntax.ts";

const timers: ReadonlySet<string> = new Set(["setTimeout", "setInterval"]);
const pages: ReadonlySet<string> = new Set(["window", "globalThis", "self"]);
const read: ReadonlySet<string> = new Set([...timers, ...pages]);

const message =
  "A test that waits a fixed time fails on a slow machine, or passes before the fault it looks for. Wait for what the test needs with the helpers of packages/core/tests/moments.ts: `atRest` before saying that nothing happened, `heldPartway` and `ended` for a transition. End a load by hand with `Promise.withResolvers`, and move a timer of the library by hand with `vi.useFakeTimers`. `setTimeout` with no delay stays allowed, for the next task.";

function timerRead(identifier: ESTree.Node & { readonly name: string }): ESTree.Node | undefined {
  if (timers.has(identifier.name)) return identifier;
  const access = identifier.parent;
  if (access?.type !== "MemberExpression" || access.object !== identifier) return undefined;
  const { computed, property } = access;
  const name =
    property.type === "Identifier" && !computed
      ? property.name
      : property.type === "Literal"
        ? property.value
        : undefined;
  return typeof name === "string" && timers.has(name) ? access : undefined;
}

function isNextTask(timer: ESTree.Node): boolean {
  const call = timer.parent;
  if (call?.type !== "CallExpression" || call.callee !== timer) return false;
  if (call.arguments.some(({ type }) => type === "SpreadElement")) return false;
  const delay = call.arguments[1];
  return delay === undefined || (delay.type === "Literal" && delay.value === 0);
}

export const noTimedWait = defineRule({
  create(context) {
    return {
      "Program:exit"() {
        for (const { identifier } of globalReferences(context, read)) {
          if (isTypeQueryOperand(identifier)) continue;
          const timer = timerRead(identifier);
          if (timer && !isNextTask(timer)) context.report({ node: timer, message });
        }
      },
    };
  },
});
