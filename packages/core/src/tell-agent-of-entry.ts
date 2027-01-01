import { createEffect, flush } from "solid-js";
import type { EntryFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Options = Pick<EntryFieldHooks, "enter"> & {
  readonly min?: number;
  readonly max?: number;
  readonly disabled: boolean;
  readonly value?: string;
};

const withoutSpaces = (text: string) => text.replace(/\s/g, "");

const holdsNumber = (component: EntryFieldHooks["component"]) =>
  component === "pagination" || component === "rating";

const entryOf = ({ component, reads = withoutSpaces }: EntryFieldHooks) =>
  definePrimitive({
    name: component,
    options: {
      disabled: "boolean",
      enter: "callback",
      min: "number",
      max: "number",
      value: (text) => text && (reads(text) ?? text),
    },
    state: ({ disabled, min, max }: Options) => ({ disabled, min, max, value: "" }),
    sync: ({ disabled, min, max }) => ({ disabled, min, max }),
    api: (context) => {
      const change = createChange(context);
      const enter = (text: string) => {
        if (!context.options().enter(text)) throw new Error("The value did not go in.");
        flush();
        return true;
      };
      return {
        setValue: (asked: unknown) => {
          if (typeof asked !== "string" && typeof asked !== "number")
            throw new Error("The value is a text.");
          return enter(String(asked));
        },
        clear: () => enter(""),
        tell: (value: string) => {
          change("value", value, { reason: "reset" });
        },
      };
    },
    slots: (slot) => ({ root: slot({}) }),
    agent: {
      actions: holdsNumber(component) ? ["setValue"] : ["setValue", "clear"],
      secret: component === "pin-input",
    },
  });

export function tellAgentOfEntry(hooks: EntryFieldHooks) {
  const { value, isOff, enter, limits } = hooks;
  const behaviour = createBehaviour(entryOf(hooks), () => ({
    disabled: isOff(),
    enter,
    ...limits?.(),
  }));
  createEffect(value, behaviour.api.tell);
  return behaviour.refOf("root");
}
