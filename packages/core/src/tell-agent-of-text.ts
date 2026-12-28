import { createMutationObserverTarget } from "@osechi/primitives";
import { isServer } from "@solidjs/web";
import { flush, onSettled } from "solid-js";
import type { NativeField, TellAgent } from "#/src/agent-fields.ts";
import { createBehaviour, input, textarea } from "#/src/headless.ts";

const primitives = { input, textarea };

const whereAFirstTextIs = {
  attributeFilter: ["type", "value"],
  characterData: true,
  childList: true,
  subtree: true,
};

export const tellAgentOfText: TellAgent = (kind, element, onFilled) => {
  const afterTheSdkWrote = () => {
    flush();
    if (!element.isConnected) return;
    element.dispatchEvent(new Event("change", { bubbles: true }));
    onFilled?.(element);
    tellWhatIsShown();
  };
  const options = {
    onValueChange: (_text: string, { reason }: { readonly reason: string }) => {
      if (reason === "imperative") queueMicrotask(afterTheSdkWrote);
    },
  };
  const primitive: (typeof primitives)[NativeField] = primitives[kind];
  const behaviour = createBehaviour(primitive, () => options);
  const tellWhatIsShown = () => {
    behaviour.api.setValue(element.value, { reason: "reset" });
  };
  const tellTheSdk = behaviour.refOf("root");
  if (!isServer) tellTheSdk(element);
  createMutationObserverTarget(tellWhatIsShown, whereAFirstTextIs, () => element);
  onSettled(tellWhatIsShown);
};
