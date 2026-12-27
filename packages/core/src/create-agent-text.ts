import { createMutationObserverTarget } from "@osechi/primitives";
import { isServer, type JSX } from "@solidjs/web";
import { flush, onSettled } from "solid-js";
import { createBehaviour, input, textarea } from "#/src/headless.ts";

const primitives = { input, textarea };

type Kind = keyof typeof primitives;

const whereAFirstTextIs = {
  attributeFilter: ["type", "value"],
  characterData: true,
  childList: true,
  subtree: true,
};

export function createAgentText<Drawn extends Kind>(
  kind: Drawn,
  control: JSX.Element,
  onFilled: (element: HTMLElementTagNameMap[Drawn]) => void = () => {},
): JSX.Element {
  const element = control as unknown as HTMLElementTagNameMap[Drawn];
  const afterTheSdkWrote = () => {
    flush();
    if (!element.isConnected) return;
    element.dispatchEvent(new Event("change", { bubbles: true }));
    onFilled(element);
    tellWhatIsShown();
  };
  const options = {
    onValueChange: (_text: string, { reason }: { readonly reason: string }) => {
      if (reason === "imperative") queueMicrotask(afterTheSdkWrote);
    },
  };
  const primitive: (typeof primitives)[Kind] = primitives[kind];
  const behaviour = createBehaviour(primitive, () => options);
  const tellWhatIsShown = () => {
    behaviour.api.setValue(element.value, { reason: "reset" });
  };
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(element);
  createMutationObserverTarget(tellWhatIsShown, whereAFirstTextIs, () => element);
  onSettled(tellWhatIsShown);
  return control;
}
