import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { giveRef } from "#/src/give-ref.ts";

const primitivesThatTellOfTheirButtons = /^(?:carousel|collapsible)-/;

const isToldByItsPrimitive = (root: object) =>
  primitivesThatTellOfTheirButtons.test(untrack(() => String(Reflect.get(root, "data-slot"))));

export function pressedByAgent(root: object) {
  const tell = agentRef("button", {});
  if (tell === undefined) return {};
  const ref = (element: HTMLElement) => {
    giveRef(Reflect.get(root, "ref"), element);
    if (!isToldByItsPrimitive(root)) tell(element);
  };
  return { ref };
}
