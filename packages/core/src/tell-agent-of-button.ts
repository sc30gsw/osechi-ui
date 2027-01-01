import { createBehaviour, definePrimitive } from "#/src/headless.ts";

const button = definePrimitive({
  name: "button",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({ root: slot({}) }),
});

export function tellAgentOfButton() {
  return createBehaviour(button, () => ({})).refOf("root");
}
