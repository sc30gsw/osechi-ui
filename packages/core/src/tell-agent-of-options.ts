import { createEffect, untrack } from "solid-js";
import type { AgentOption, RadiosFieldHooks, TimesFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";
import { pressForAgent } from "#/src/press-for-agent.ts";

type OptionsHooks = {
  readonly chosen: () => AgentOption["value"] | null | undefined;
  readonly listed: (root: HTMLElement) => readonly AgentOption[];
};

const asText = (value: AgentOption["value"] | null | undefined) => String(value ?? "");

const optionsOf = (name: "radio-group" | "time-grid", actions: readonly ("setValue" | "clear")[]) =>
  definePrimitive({
    name,
    options: { chosen: "callback", listed: "callback" },
    state: (_options: OptionsHooks) => ({ value: "" }),
    api: (context) => {
      const change = createChange(context);
      const chosen = () => untrack(context.options().chosen) ?? null;
      const listed = () => {
        const root = context.element("root");
        return root ? untrack(() => context.options().listed(root)) : [];
      };
      const isChosen = ({ value }: AgentOption) => {
        const held = chosen();
        return held !== null && asText(value) === asText(held);
      };
      return {
        setValue: (asked: unknown) => {
          const option = listed().find(({ value }) => asText(value) === String(asked));
          if (!option) return false;
          if (isChosen(option)) return true;
          const before = chosen();
          pressForAgent(option.element);
          return chosen() !== before;
        },
        clear: () => {
          const option = listed().find(isChosen);
          if (option) pressForAgent(option.element);
          const left = chosen();
          return left === null;
        },
        listed,
        tell: (value: AgentOption["value"] | null | undefined) => {
          change("value", asText(value), { reason: "reset" });
        },
      };
    },
    slots: (slot) => ({ root: slot({}) }),
    agent: { actions: [...actions], closed: true, items: (api) => api.listed() },
  });

const radioGroup = optionsOf("radio-group", ["setValue"]);
const timeGrid = optionsOf("time-grid", ["setValue", "clear"]);

function tellAgentOfOptions(primitive: typeof radioGroup, hooks: OptionsHooks) {
  const behaviour = createBehaviour(primitive, () => hooks);
  createEffect(hooks.chosen, behaviour.api.tell);
  return behaviour.refOf("root");
}

const radioIn = 'input[type="radio"], [role="radio"]';

export function tellAgentOfRadios({ chosen, valueOfCard }: RadiosFieldHooks) {
  const listed = (root: HTMLElement) =>
    Array.from(root.querySelectorAll<HTMLElement>(radioIn)).flatMap((element) => {
      const value = element instanceof HTMLInputElement ? element.value : valueOfCard(element);
      return value === undefined ? [] : { element, value, disabled: element.matches(":disabled") };
    });
  return tellAgentOfOptions(radioGroup, { chosen, listed });
}

export function tellAgentOfTimes({ chosen, times }: TimesFieldHooks) {
  const listed = (root: HTMLElement) => {
    const buttons = root.querySelectorAll("button");
    return times().flatMap((value, index) => {
      const element = buttons[index];
      return element ? { element, value, disabled: element.matches(":disabled") } : [];
    });
  };
  return tellAgentOfOptions(timeGrid, { chosen, listed });
}
