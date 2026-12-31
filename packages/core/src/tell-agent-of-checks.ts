import { createEffect, flush, onFlush } from "solid-js";
import type { CheckComponent, CheckFieldHooks, RadiosFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";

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
  const page = element.ownerDocument;
  const afterTheComponent = () => setTimeout(tell);
  page.addEventListener("change", afterTheComponent);
  page.addEventListener("reset", afterTheComponent);
  tell();
  return () => {
    page.removeEventListener("change", afterTheComponent);
    page.removeEventListener("reset", afterTheComponent);
  };
}

const checkOf = (name: CheckComponent) =>
  definePrimitive({
    name,
    options: {},
    state: (_options: object): { checked: Checked } => ({ checked: false }),
    api: (context) => {
      const change = createChange(context);
      const tell = () => {
        const element = context.element("root");
        if (element) change("checked", shownBy(element), { reason: "reset" });
      };
      return {
        setChecked: (asked: unknown) => {
          const element = context.element("root");
          if (typeof asked !== "boolean" || !element) return false;
          const pressesNeeded = shownBy(element) === "indeterminate" ? 2 : 1;
          for (let made = 0; made < pressesNeeded && shownBy(element) !== asked; made++) {
            press(element);
          }
          tell();
          return shownBy(element) === asked;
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

export function tellAgentOfCheck({ component, shown }: CheckFieldHooks) {
  const behaviour = createBehaviour(checks[component], () => ({}));
  createEffect(shown, () => onFlush(() => behaviour.api.tell()));
  return behaviour.refOf("root");
}

const radioIn = 'input[type="radio"], [role="radio"]';

const labelOf = (radio: HTMLElement) =>
  (
    radio.ariaLabel ??
    (isInput(radio) ? radio.labels?.[0]?.textContent : radio.textContent) ??
    ""
  ).trim();

const valueOf = (radio: HTMLElement) =>
  isInput(radio) && radio.hasAttribute("value") ? radio.value : labelOf(radio);

const radioGroup = definePrimitive({
  name: "radio-group",
  options: {},
  state: (_options: object) => ({ value: "" }),
  api: (context) => {
    const change = createChange(context);
    const radios = () =>
      Array.from(context.element("root")?.querySelectorAll<HTMLElement>(radioIn) ?? []);
    const shown = () => {
      const chosen = radios().find((radio) => shownBy(radio) === true);
      return chosen ? valueOf(chosen) : "";
    };
    const tell = () => {
      change("value", shown(), { reason: "reset" });
    };
    return {
      setValue: (asked: unknown) => {
        const value = String(asked);
        const radio = radios().find((each) => valueOf(each) === value);
        if (!radio) return false;
        if (shown() !== value) press(radio);
        tell();
        return shown() === value;
      },
      radiosShown: () =>
        radios().map((radio) => ({
          value: valueOf(radio),
          label: labelOf(radio),
          disabled: radio.matches(":disabled"),
        })),
      tell,
    };
  },
  slots: (slot) => ({
    root: slot({ bind: (element, { api }) => tellsAfterEachChange(element, api.tell) }),
  }),
  agent: { actions: ["setValue"], closed: true, items: (api) => api.radiosShown() },
});

export function tellAgentOfRadios({ shown }: RadiosFieldHooks) {
  const behaviour = createBehaviour(radioGroup, () => ({}));
  createEffect(shown, () => onFlush(() => behaviour.api.tell()));
  return behaviour.refOf("root");
}
