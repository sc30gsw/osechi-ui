import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { giveRef } from "#/src/give-ref.ts";

const toldByTheirPart = new Set<unknown>([
  "carousel-indicator",
  "carousel-next",
  "carousel-play-toggle",
  "carousel-previous",
  "collapsible-trigger",
]);

const isToldByItsPart = (root: object) =>
  toldByTheirPart.has(untrack(() => Reflect.get(root, "data-slot")));

export function pressedByAgent(root: object) {
  const tell = agentRef("button", {});
  if (tell === undefined) return {};
  const ref = (element: HTMLElement) => {
    giveRef(Reflect.get(root, "ref"), element);
    if (!isToldByItsPart(root)) tell(element);
  };
  return { ref };
}
