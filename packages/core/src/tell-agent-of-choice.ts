import { isServer } from "@solidjs/web";
import { onSettled } from "solid-js";
import type { AgentFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

type Choice = string | readonly string[];

type Options = {
  readonly onValueChange?: (
    value: Choice,
    details: { readonly reason: "imperative" | "input-change" | "reset" },
  ) => void;
};

const isSelect = (element: Element | null | undefined) => element instanceof HTMLSelectElement;

function shownIn(select: HTMLSelectElement): Choice {
  return select.multiple
    ? Array.from(select.selectedOptions, (option) => option.value)
    : select.value;
}

function choose(select: HTMLSelectElement, choice: Choice): void {
  if (typeof choice === "string") select.value = choice;
  else for (const option of select.options) option.selected = choice.includes(option.value);
  select.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

const nativeSelect = definePrimitive({
  name: "native-select",
  options: { onValueChange: "callback" },
  formField: true,
  state: (_options: Options): { value: Choice } => ({ value: "" }),
  api: (context) => {
    const change = createChange(context);
    const drawn = () => {
      const element = context.element("root");
      return isSelect(element) ? element : undefined;
    };
    return {
      setValue: (value: Choice) => {
        const select = drawn();
        if (select === undefined || !change("value", value, { reason: "imperative" })) return false;
        choose(select, value);
        return true;
      },
      optionsShown: () =>
        Array.from(drawn()?.options ?? [], (option) => ({
          value: option.value,
          label: option.label,
          disabled: option.matches(":disabled"),
        })),
      tell: (select: HTMLSelectElement, reason: "input-change" | "reset", event?: Event) =>
        change("value", shownIn(select), { reason, event }),
    };
  },
  slots: (slot) => ({
    root: slot({
      bind: (element, { api }) => {
        if (!isSelect(element)) return;
        const page = element.ownerDocument;
        const afterChange = (event: Event) => api.tell(element, "input-change", event);
        const afterReset = (event: Event) => {
          if (event.target === element.form) setTimeout(() => api.tell(element, "reset"));
        };
        element.addEventListener("change", afterChange);
        page.addEventListener("reset", afterReset);
        return () => {
          element.removeEventListener("change", afterChange);
          page.removeEventListener("reset", afterReset);
        };
      },
    }),
  }),
  agent: { actions: ["setValue"], closed: true, items: (api) => api.optionsShown() },
});

export function tellAgentOfChoice(
  select: HTMLSelectElement,
  { onTold }: AgentFieldHooks<HTMLSelectElement>,
): void {
  const behaviour = createBehaviour(nativeSelect, () => ({}));
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(select);
  const tellWhatIsShown = () => {
    behaviour.api.tell(select, "reset");
  };
  onTold?.(tellWhatIsShown);
  onSettled(tellWhatIsShown);
}
