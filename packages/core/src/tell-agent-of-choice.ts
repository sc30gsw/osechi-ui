import { isServer } from "@solidjs/web";
import { onSettled } from "solid-js";
import type { ChoiceFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Choice = string | readonly string[];

const isOption = (value: unknown) => typeof value === "string" || typeof value === "number";

function choiceIn(select: HTMLSelectElement, asked: unknown): Choice | undefined {
  if (!select.multiple) return isOption(asked) ? String(asked) : undefined;
  const values = [asked].flat();
  return values.every(isOption) ? values.map(String) : undefined;
}

function shownIn(select: HTMLSelectElement): Choice {
  return select.multiple
    ? Array.from(select.selectedOptions, (option) => option.value)
    : select.value;
}

function isSameChoice(one: Choice, other: Choice): boolean {
  if (typeof one === "string" || typeof other === "string") return one === other;
  return new Set(one).symmetricDifference(new Set(other)).size === 0;
}

function choose(select: HTMLSelectElement, choice: Choice): void {
  if (typeof choice === "string") select.value = choice;
  else for (const option of select.options) option.selected = choice.includes(option.value);
  select.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

const nativeSelect = definePrimitive({
  name: "native-select",
  options: { select: "value" },
  formField: true,
  state: (_options: { readonly select: HTMLSelectElement }): { value: Choice } => ({ value: "" }),
  api: (context) => {
    const change = createChange(context);
    const tell = (chosenBy?: Event) => {
      const shown = shownIn(context.options().select);
      if (isSameChoice(shown, context.store.get().value)) return;
      const details = chosenBy
        ? { reason: "input-change", event: chosenBy }
        : { reason: "reset", source: "programmatic" as const };
      change("value", shown, details);
    };
    return {
      setValue: (asked: unknown) => {
        const { select } = context.options();
        const choice = choiceIn(select, asked);
        if (choice === undefined) return false;
        tell();
        const changes = change("value", choice, { reason: "imperative" });
        if (changes && !isSameChoice(choice, shownIn(select))) choose(select, choice);
        return changes;
      },
      optionsShown: () =>
        Array.from(context.options().select.options, (option) => ({
          value: option.value,
          label: option.label,
          disabled: option.matches(":disabled"),
        })),
      tell,
    };
  },
  slots: (slot) => ({
    root: slot({
      bind: (element, { api }) => {
        const afterReset = () => setTimeout(() => api.tell());
        element.addEventListener("change", api.tell);
        document.addEventListener("reset", afterReset, true);
        return () => document.removeEventListener("reset", afterReset, true);
      },
    }),
  }),
  agent: { actions: ["setValue"], closed: true, items: (api) => api.optionsShown() },
});

export function tellAgentOfChoice(select: HTMLSelectElement, { onTold }: ChoiceFieldHooks): void {
  const behaviour = createBehaviour(nativeSelect, () => ({ select }));
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(select);
  const tellWhatIsShown = () => behaviour.api.tell();
  onTold(tellWhatIsShown);
  onSettled(tellWhatIsShown);
}
