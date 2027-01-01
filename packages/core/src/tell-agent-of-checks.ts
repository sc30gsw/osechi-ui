import { createEffect, onFlush, untrack } from "solid-js";
import type { CheckComponent, CheckFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, createChange, definePrimitive } from "#/src/headless.ts";
import { pressForAgent } from "#/src/press-for-agent.ts";

type Checked = boolean | "indeterminate";

const isInput = (element: Element | undefined) => element instanceof HTMLInputElement;

function shownBy(element: HTMLElement): Checked {
  if (isInput(element)) return element.indeterminate ? "indeterminate" : element.checked;
  const shown = element.ariaChecked;
  return shown === "mixed" ? "indeterminate" : shown === "true";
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
          if (shownBy(element) !== asked) pressForAgent(element);
          if (wasPartly && shownBy(element) === !asked) pressForAgent(element);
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
