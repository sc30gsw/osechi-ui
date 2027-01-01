import { createMutationObserverTarget } from "@osechi/primitives";
import { createSignal, onCleanup, onSettled, untrack } from "solid-js";
import type { ErrorHooks } from "#/src/agent-fields.ts";
import { createBehaviour, definePrimitive } from "#/src/headless.ts";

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
    if (!(node instanceof Element) || node.matches(unreadable)) return "";
    const { display } = getComputedStyle(node);
    if (display === "none") return "";
    return display.startsWith("inline") ? spacedText(node) : ` ${spacedText(node)} `;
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

const secretPurpose = /\b(?:password|(?:current|new)-password|one-time-code|cc-[a-z-]+)\b/i;

const isSecret = (control: Element) =>
  control.closest("[data-agent-secret]") !== null ||
  secretPurpose.test(`${control.getAttribute("type")} ${control.getAttribute("autocomplete")}`);

const controls = "input, select, textarea, [data-agent-secret]";

function refusalOf(message: HTMLElement, field: ErrorHooks | undefined): Refusal {
  const control = field && nearby(message, field.controlId());
  const labelId = field?.labelId?.();
  const label = labelId === undefined ? null : nearby(message, labelId);
  const around = field ? [...(message.parentElement?.querySelectorAll(controls) ?? [])] : [];
  const secret = [control ?? [], around]
    .flat()
    .some((each) => !message.contains(each) && isSecret(each));
  const error = secret ? "[redacted]" : readableText(message);
  if (error === "") return nothingRefused;
  const name = (label && readableText(label)) || (control && nameOf(control));
  return { errors: [error], value: name ? `${name}: ${error}` : error };
}

const whatChangesARefusal = {
  attributes: true,
  characterData: true,
  childList: true,
  subtree: true,
};

export function tellAgentOfError(field: ErrorHooks | undefined) {
  let message: HTMLElement | undefined;
  const [region, setRegion] = createSignal<Element | null>(null);
  const behaviour = createBehaviour(refusedField, () => ({}));
  const tellTheSdk = behaviour.refOf("root");
  const tell = () => {
    const shown = message;
    if (shown) behaviour.api.tell(untrack(() => refusalOf(shown, field)));
  };
  createMutationObserverTarget(tell, whatChangesARefusal, region);
  onSettled(() => {
    tell();
    setRegion((field && message?.parentElement) ?? message ?? null);
  });
  onCleanup(() => behaviour.api.tell(nothingRefused));
  return (element: HTMLElement) => {
    message = element;
    tellTheSdk(element);
  };
}
