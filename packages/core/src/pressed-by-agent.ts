import { agentRef } from "#/src/agent-fields.ts";
import { giveRef } from "#/src/give-ref.ts";

export function pressedByAgent(root: object) {
  const tell = agentRef("button", {});
  return tell === undefined
    ? {}
    : { ref: [(element: HTMLElement) => giveRef(Reflect.get(root, "ref"), element), tell] };
}
