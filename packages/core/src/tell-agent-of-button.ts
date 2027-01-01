import type { ButtonHooks } from "#/src/agent-fields.ts";
import { createBehaviour, definePrimitive } from "#/src/headless.ts";

type Options = { readonly disabled: boolean };

const button = definePrimitive({
  name: "button",
  options: { disabled: "boolean" },
  state: ({ disabled }: Options) => ({ disabled }),
  sync: ({ disabled }) => ({ disabled }),
  api: () => ({}),
  slots: (slot) => ({ root: slot({}) }),
});

export function tellAgentOfButton({ isOff }: ButtonHooks) {
  return createBehaviour(button, () => ({ disabled: isOff?.() ?? false })).refOf("root");
}
