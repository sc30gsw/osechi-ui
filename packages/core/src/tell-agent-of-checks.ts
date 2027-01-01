import { createEffect, flush, onFlush, untrack } from "solid-js";
import type { CheckComponent, CheckFieldHooks, RadiosFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";
import type { RadioValue } from "#/src/radio-types.ts";

type Checked = boolean | "indeterminate";

const isInput = (element: Element | undefined) => element instanceof HTMLInputElement;

function shownBy(element: HTMLElement): Checked {
  if (isInput(element)) return element.indeterminate ? "indeterminate" : element.checked;
  const shown = element.ariaChecked;
  return shown === "mixed" ? "indeterminate" : shown === "true";
}

function press(element: HTMLElement): void {
  element.click();
  flush();
}

function tellsAfterEachChange(element: HTMLElement, tell: () => void): () => void {
  const places = new Set([document, element.getRootNode()]);
  const afterTheEvent = () => setTimeout(tell);
  for (const place of places) {
    place.addEventListener("change", afterTheEvent, true);
    place.addEventListener("reset", afterTheEvent, true);
  }
  tell();
  return () => {
    for (const place of places) {
      place.removeEventListener("change", afterTheEvent, true);
      place.removeEventListener("reset", afterTheEvent, true);
    }
  };
}

const checkOf = (name: CheckComponent) =>
  definePrimitive({
    name,
    options: { held: "callback" },
    state: (_options: Pick<CheckFieldHooks, "held">): { checked: Checked } => ({ checked: false }),
    api: (context) => {
      const change = createChange(context);
      const keptBy = (element: HTMLElement): Checked => {
        const shown = shownBy(element);
        if (shown === "indeterminate") return shown;
        return untrack(context.options().held) ?? shown;
      };
      const tell = () => {
        const element = context.element("root");
        if (element) change("checked", keptBy(element), { reason: "reset" });
      };
      return {
        setChecked: (asked: unknown) => {
          const element = context.element("root");
          if (typeof asked !== "boolean" || !element) return false;
          const wasPartly = shownBy(element) === "indeterminate";
          if (shownBy(element) !== asked) press(element);
          if (wasPartly && shownBy(element) === !asked) press(element);
          tell();
          return keptBy(element) === asked;
        },
        tell,
      };
    },
    slots: (slot) => ({
      root: slot({ bind: (element, { api }) => tellsAfterEachChange(element, api.tell) }),
    }),
    agent: { actions: ["setChecked"] },
  });

const checks = {
  checkbox: checkOf("checkbox"),
  radio: checkOf("radio"),
  switch: checkOf("switch"),
};

export function tellAgentOfCheck({ component, held, isPartly }: CheckFieldHooks) {
  const behaviour = createBehaviour(checks[component], () => ({ held }));
  createEffect(
    () => [held(), isPartly?.()],
    () => onFlush(() => behaviour.api.tell()),
  );
  return behaviour.refOf("root");
}

const radioIn = 'input[type="radio"], [role="radio"]';

const asText = (value: RadioValue | null | undefined) => String(value ?? "");

const radioGroup = definePrimitive({
  name: "radio-group",
  options: { chosen: "callback", valueOfCard: "callback" },
  state: (_options: RadiosFieldHooks) => ({ value: "" }),
  api: (context) => {
    const change = createChange(context);
    const chosen = () => untrack(context.options().chosen);
    const radios = () =>
      Array.from(
        context.element("root")?.querySelectorAll<HTMLElement>(radioIn) ?? [],
        (element) => ({
          element,
          value: isInput(element) ? element.value : context.options().valueOfCard(element),
          disabled: element.matches(":disabled"),
        }),
      ).filter(({ value }) => value !== undefined);
    return {
      setValue: (asked: unknown) => {
        const radio = radios().find(({ value }) => asText(value) === String(asked))?.element;
        if (!radio) return false;
        if (shownBy(radio) === true) return true;
        const before = chosen();
        press(radio);
        return chosen() !== before;
      },
      radios,
      tell: (value: RadioValue | null) => {
        change("value", asText(value), { reason: "reset" });
      },
    };
  },
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ["setValue"], closed: true, items: (api) => api.radios() },
});

export function tellAgentOfRadios(hooks: RadiosFieldHooks) {
  const behaviour = createBehaviour(radioGroup, () => hooks);
  createEffect(hooks.chosen, behaviour.api.tell);
  return behaviour.refOf("root");
}
