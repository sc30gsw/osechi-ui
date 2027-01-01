import { createMutationObserver } from "@osechi/primitives";
import { onCleanup, onSettled } from "solid-js";
import type { ErrorHooks } from "#/src/agent-fields.ts";
import { createBehaviour, definePrimitive } from "#/src/headless.ts";

type Options = { readonly messageId: string | undefined };

const errorsOf = ({ messageId = "" }: Options) => ({ errors: [messageId] });

const refusedField = definePrimitive({
  name: "field",
  options: { messageId: "string" },
  state: (options: Options) => ({ ...errorsOf(options), value: "" }),
  sync: errorsOf,
  api: ({ store }) => ({ tell: (message: string) => store.set({ value: message }) }),
  slots: (slot) => ({ root: slot({}), error: slot({}) }),
});

const keptFromAgents = "[data-agent-hidden], [data-agent-secret]";

const readableText = (element: HTMLElement) =>
  element.querySelector(keptFromAgents)
    ? ""
    : (element.textContent ?? "").replace(/\s+/g, " ").trim();

const controlDescribedBy = ({ id, ownerDocument }: HTMLElement) =>
  id === "" ? null : ownerDocument.querySelector(`[aria-describedby~="${CSS.escape(id)}"]`);

export function tellAgentOfError({ id }: ErrorHooks) {
  let message: HTMLElement | undefined;
  const behaviour = createBehaviour(refusedField, () => ({ messageId: id() }));
  const tellTheControl = behaviour.refOf("root");
  const tellTheMessage = behaviour.refOf("error");
  const readMessage = () => {
    if (message) behaviour.api.tell(readableText(message));
  };
  const watch = createMutationObserver<HTMLElement>(readMessage, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  onSettled(() => {
    readMessage();
    const control = message && controlDescribedBy(message);
    if (control) tellTheControl(control);
  });
  onCleanup(() => behaviour.api.tell(""));
  return (element: HTMLElement) => {
    message = element;
    watch(element);
    tellTheMessage(element);
  };
}
