import { createMutationObserverTarget } from "@osechi/primitives";
import { createSignal, onCleanup, onSettled, untrack } from "solid-js";
import type { ErrorHooks } from "#/src/agent-fields.ts";
import { createBehaviour, definePrimitive } from "#/src/headless.ts";
import { isSecretControl } from "#/src/secret-control.ts";
import { stableClass } from "#/src/stable-class.ts";

type Refusal = { readonly errors: readonly string[]; readonly value: string };

const nothingRefused: Refusal = { errors: [], value: "" };

const refusedField = definePrimitive({
  name: "field",
  state: () => nothingRefused,
  api: ({ store }) => ({ tell: (refusal: Refusal) => store.set(refusal) }),
  slots: (slot) => ({ root: slot({}) }),
  agent: { shown: ({ errors }) => errors.length > 0 },
});

const unreadable =
  "[hidden], [aria-hidden=true], [data-agent-hidden], [data-agent-secret], input, select, textarea";

function spacedText(element: Element): string {
  return Array.from(element.childNodes, (node) => {
    if (node instanceof Text) return node.data;
    if (node instanceof HTMLBRElement) return " ";
    if (!(node instanceof Element) || node.matches(unreadable)) return "";
    const { display } = getComputedStyle(node);
    if (display === "none") return "";
    return display === "" || display.startsWith("inline")
      ? spacedText(node)
      : ` ${spacedText(node)} `;
  }).join("");
}

const readableText = (element: Element) => spacedText(element).replace(/\s+/g, " ").trim();

const nearby = (element: Element, id: string) =>
  (element.getRootNode() as ParentNode & Node).querySelector(`#${CSS.escape(id)}`);

function nameOf(control: Element): string {
  const named = (control.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((id) => nearby(control, id) ?? []);
  const labels = "labels" in control ? [...((control as HTMLInputElement).labels ?? [])] : [];
  const texts = (elements: readonly Element[]) => elements.map(readableText).join(" ").trim();
  return texts(named) || control.getAttribute("aria-label")?.trim() || texts(labels);
}

const controls = "input, select, textarea, [data-agent-secret]";

const wrapperRoot = `.${stableClass("InputWrapper", "root")}`;

function regionOf(message: HTMLElement, field: ErrorHooks): Element {
  const { parentElement } = message;
  const control = nearby(message, field.controlId());
  if (control && parentElement?.contains(control)) return parentElement;
  return message.closest(wrapperRoot) ?? parentElement ?? message;
}

function isOfASecretField(message: HTMLElement, field: ErrorHooks): boolean {
  const control = nearby(message, field.controlId());
  const around = regionOf(message, field).querySelectorAll(controls);
  return [control ?? [], ...around]
    .flat()
    .some((each) => !message.contains(each) && isSecretControl(each));
}

function nameOfField(message: HTMLElement, field: ErrorHooks): string {
  const labelId = field.labelId?.();
  const label = labelId === undefined ? null : nearby(message, labelId);
  const control = nearby(message, field.controlId());
  return (label && readableText(label)) || (control ? nameOf(control) : "");
}

function refusalOf(error: string, name: string): Refusal {
  if (error === "") return nothingRefused;
  return { errors: [error], value: name === "" ? error : `${name}: ${error}` };
}

const whatChangesARefusal = {
  attributes: true,
  characterData: true,
  childList: true,
  subtree: true,
};

const hiddenFromAgents = "data-agent-hidden";

export function tellAgentOfError(field: ErrorHooks | undefined) {
  let message: HTMLElement | undefined;
  let isHiddenByUs = false;
  const [region, setRegion] = createSignal<Element | null>(null);
  const behaviour = createBehaviour(refusedField, () => ({}));
  const tellTheSdk = behaviour.refOf("root");
  const hideIfSecret = (shown: HTMLElement, secret: boolean) => {
    if (secret === isHiddenByUs) return;
    isHiddenByUs = secret;
    shown.toggleAttribute(hiddenFromAgents, secret);
  };
  const read = (shown: HTMLElement): Refusal => {
    if (!isHiddenByUs && shown.hasAttribute(hiddenFromAgents)) return nothingRefused;
    const text = readableText(shown);
    if (field === undefined) return refusalOf(text, "");
    const secret = isOfASecretField(shown, field);
    hideIfSecret(shown, secret);
    return refusalOf(secret && text !== "" ? "[redacted]" : text, nameOfField(shown, field));
  };
  const tell = () => {
    const shown = message;
    if (shown) behaviour.api.tell(untrack(() => read(shown)));
  };
  createMutationObserverTarget(tell, whatChangesARefusal, region);
  onSettled(() => {
    const shown = message;
    if (shown === undefined) return;
    tell();
    const shownIn = field ? untrack(() => regionOf(shown, field)) : shown;
    tellTheSdk(shownIn);
    setRegion(shownIn);
  });
  onCleanup(() => behaviour.api.tell(nothingRefused));
  return (element: HTMLElement) => {
    message = element;
  };
}
