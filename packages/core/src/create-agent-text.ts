import { isServer, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { createBehaviour, input, textarea } from "#/src/headless.ts";

const primitives = { input, textarea };

type Kind = keyof typeof primitives;

function letTheSdkReadWhatIsShown(element: HTMLInputElement | HTMLTextAreaElement): void {
  const shown = element.value;
  element.value = shown;
}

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
    letTheSdkReadWhatIsShown(element);
  };
  const options = {
    onValueChange: (_text: string, { reason }: { readonly reason: string }) => {
      if (reason === "imperative") queueMicrotask(afterTheSdkWrote);
    },
  };
  const primitive: (typeof primitives)[Kind] = primitives[kind];
  const tellTheSdk = createBehaviour(primitive, () => options).refOf("root");
  if (!isServer) tellTheSdk(element);
  return control;
}
