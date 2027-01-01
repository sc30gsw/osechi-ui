import { createEffect, latest, untrack } from "solid-js";
import type { DatesFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Shown = string | readonly string[];

type Options = Pick<DatesFieldHooks, "enter"> & { readonly disabled: boolean; value?: Shown };

const textsIn = (asked: unknown): readonly string[] => {
  const texts = [asked ?? []].flat();
  if (!texts.every((text) => typeof text === "string"))
    throw new Error("The value is a date as YYYY-MM-DD, or a list of them.");
  return texts.map((text) => text.trim()).filter(Boolean);
};

const datesOf = ({ component, reads, value }: DatesFieldHooks) =>
  definePrimitive({
    name: component,
    options: {
      disabled: "boolean",
      enter: "callback",
      value: (asked) => reads(textsIn(asked)) ?? asked,
    },
    state: ({ disabled }: Options): { disabled: boolean; value: Shown } => ({
      disabled,
      value: "",
    }),
    sync: ({ disabled }) => ({ disabled }),
    api: (context) => {
      const change = createChange(context);
      const tell = (dates: Shown) => {
        change("value", dates, { reason: "reset" });
      };
      const enter = (dates: readonly string[]) => {
        if (!context.options().enter(dates)) throw new Error("The value did not go in.");
        tell(untrack(() => latest(value)));
        return true;
      };
      return {
        setValue: (asked: unknown) => enter(textsIn(asked)),
        clear: () => enter([]),
        tell,
      };
    },
    slots: (slot) => ({ root: slot({}) }),
    agent: { actions: ["setValue", "clear"] },
  });

export function tellAgentOfDates(hooks: DatesFieldHooks) {
  const { value, isOff, enter } = hooks;
  const behaviour = createBehaviour(datesOf(hooks), () => ({ disabled: isOff(), enter }));
  createEffect(value, behaviour.api.tell);
  return behaviour.refOf("root");
}
