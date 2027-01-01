import { createEffect } from "solid-js";
import type { EntryComponent, EntryFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Options = Pick<EntryFieldHooks, "enter"> & { readonly disabled: boolean };

const entryOf = (name: EntryComponent, secret: boolean, written = (text: string) => text) =>
  definePrimitive({
    name,
    options: { disabled: "boolean", enter: "callback" },
    state: ({ disabled }: Options) => ({ disabled, value: "" }),
    sync: ({ disabled }) => ({ disabled }),
    api: (context) => {
      const change = createChange(context);
      const enter = (text: string) => {
        if (!context.options().enter(text)) throw new Error("The value did not go in.");
        return true;
      };
      return {
        setValue: (asked: unknown) => {
          if (typeof asked !== "string" && typeof asked !== "number")
            throw new Error("The value is a text.");
          return enter(written(String(asked)));
        },
        clear: () => enter(""),
        tell: (value: string) => {
          change("value", value, { reason: "reset" });
        },
      };
    },
    slots: (slot) => ({ root: slot({}) }),
    agent: { actions: ["setValue", "clear"], secret },
  });

const entries = {
  "pin-input": entryOf("pin-input", true, (text) => text.replace(/\s/g, "")),
  "time-picker": entryOf("time-picker", false),
};

export function tellAgentOfEntry({ component, value, isOff, enter }: EntryFieldHooks) {
  const behaviour = createBehaviour(entries[component], () => ({ disabled: isOff(), enter }));
  createEffect(value, behaviour.api.tell);
  return behaviour.refOf("root");
}
