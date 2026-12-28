import { isServer } from "@solidjs/web";
import { onSettled } from "solid-js";
import type { ChoiceFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Choice = string | readonly string[];

const isSelect = (element: Element | null | undefined) => element instanceof HTMLSelectElement;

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
  options: {},
  formField: true,
  state: (_options: object): { value: Choice } => ({ value: "" }),
  api: (context) => {
    const change = createChange(context);
    const drawn = () => {
      const element = context.element("root");
      return isSelect(element) ? element : undefined;
    };
    const tell = (select: HTMLSelectElement, chosenBy?: Event) => {
      const shown = shownIn(select);
      if (isSameChoice(shown, context.store.get().value)) return;
      const details = chosenBy
        ? { reason: "input-change", event: chosenBy }
        : { reason: "reset", source: "programmatic" as const };
      change("value", shown, details);
    };
    return {
      setValue: (asked: unknown) => {
        const select = drawn();
        const choice = select && choiceIn(select, asked);
        if (select === undefined || choice === undefined) return false;
        tell(select);
        if (!change("value", choice, { reason: "imperative" })) return false;
        if (!isSameChoice(choice, shownIn(select))) choose(select, choice);
        return true;
      },
      optionsShown: () =>
        Array.from(drawn()?.options ?? [], (option) => ({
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
        if (!isSelect(element)) return;
        const page = element.ownerDocument;
        const afterChange = (event: Event) => api.tell(element, event);
        const afterReset = (event: Event) => {
          if (event.target === element.form) setTimeout(() => api.tell(element));
        };
        element.addEventListener("change", afterChange);
        page.addEventListener("reset", afterReset, true);
        return () => {
          element.removeEventListener("change", afterChange);
          page.removeEventListener("reset", afterReset, true);
        };
      },
    }),
  }),
  agent: { actions: ["setValue"], closed: true, items: (api) => api.optionsShown() },
});

export function tellAgentOfChoice(select: HTMLSelectElement, { onTold }: ChoiceFieldHooks): void {
  const behaviour = createBehaviour(nativeSelect, () => ({}));
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(select);
  const tellWhatIsShown = () => behaviour.api.tell(select);
  onTold(tellWhatIsShown);
  onSettled(tellWhatIsShown);
}
