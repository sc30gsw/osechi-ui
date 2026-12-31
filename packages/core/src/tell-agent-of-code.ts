import { isServer } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
import type { CodeFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Options = Pick<CodeFieldHooks, "code" | "enter"> & { readonly disabled: boolean };

const pinInput = definePrimitive({
  name: "pin-input",
  options: { code: "callback", disabled: "boolean", enter: "callback" },
  state: ({ disabled }: Options) => ({ disabled, value: "" }),
  sync: ({ disabled }) => ({ disabled }),
  api: (context) => {
    const change = createChange(context);
    const enter = (text: string) => {
      const { code, enter: enterCells } = context.options();
      if (!enterCells(text))
        throw new Error("This code does not take these characters, or not as many of them.");
      change("value", untrack(code), { reason: "imperative" });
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
        change("value", code, { reason: "reset", source: "programmatic" });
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
  const behaviour = createBehaviour(pinInput, () => ({ code, disabled: isOff(), enter }));
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(group);
  createEffect(code, behaviour.api.tell);
}
