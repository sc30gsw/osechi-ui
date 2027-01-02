import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { giveRef } from "#/src/give-ref.ts";

const isToldAsACollapsible = (root: object) =>
  untrack(() => Reflect.get(root, "data-slot")) === "collapsible-trigger";

export function pressedByAgent(root: object) {
  const tell = agentRef("button", {});
  if (tell === undefined) return {};
  const ref = (element: HTMLElement) => {
    giveRef(Reflect.get(root, "ref"), element);
    if (!isToldAsACollapsible(root)) tell(element);
  };
  return { ref };
}
