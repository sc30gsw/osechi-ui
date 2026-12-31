import { isServer } from "@solidjs/web";
import { createEffect } from "solid-js";
import type { CodeFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Options = Pick<CodeFieldHooks, "enter"> & { readonly disabled: boolean };

const pinInput = definePrimitive({
  name: "pin-input",
  options: { disabled: "boolean", enter: "callback" },
  state: ({ disabled }: Options) => ({ disabled, value: "" }),
  sync: ({ disabled }) => ({ disabled }),
  api: (context) => {
    const change = createChange(context);
    const enter = (text: string) => {
      if (!context.options().enter(text)) throw new Error("The code did not go in.");
      return true;
    };
    return {
      setValue: (asked: unknown) => {
        if (typeof asked !== "string" && typeof asked !== "number")
          throw new Error("A code is a text.");
        return enter(String(asked).replace(/\s/g, ""));
      },
      clear: () => enter(""),
      tell: (code: string) => {
        change("value", code, { reason: "reset" });
      },
    };
  },
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ["setValue", "clear"], secret: true },
});

export function tellAgentOfCode(
  group: HTMLDivElement,
  { code, isOff, enter }: CodeFieldHooks,
): void {
  const behaviour = createBehaviour(pinInput, () => ({ disabled: isOff(), enter }));
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(group);
  createEffect(code, behaviour.api.tell);
}
