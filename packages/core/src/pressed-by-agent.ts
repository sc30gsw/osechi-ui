import { merge } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { giveRef } from "#/src/give-ref.ts";

export function pressedByAgent<Part extends object>(part: Part): Part {
  const tell = agentRef("button", {});
  if (tell === undefined) return part;
  const ref = [(element: HTMLElement) => giveRef(Reflect.get(part, "ref"), element), tell];
  return merge(part, { ref }) as Part;
}
