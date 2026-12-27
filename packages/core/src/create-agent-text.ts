import { giveRef } from "#/src/give-ref.ts";
import { createBehaviour, input, textarea } from "#/src/headless.ts";

type TextElement = HTMLInputElement | HTMLTextAreaElement;

const primitives = { input, textarea };

export function createAgentText(
  kind: keyof typeof primitives,
  given: () => unknown,
  onFilled: (element: TextElement) => void = () => {},
): (element: TextElement) => void {
  let element: TextElement | undefined;
  const finish = () => {
    if (element === undefined) return;
    element.dispatchEvent(new Event("change", { bubbles: true }));
    onFilled(element);
    const shown = element.value;
    element.value = shown;
  };
  const options = {
    onValueChange: (_text: string, { source }: { readonly source: string }) => {
      if (source === "agent") queueMicrotask(finish);
    },
  };
  const tellTheSdk = createBehaviour(primitives[kind], () => options).refOf("root");
  return (drawn) => {
    element = drawn;
    giveRef(given(), drawn);
    tellTheSdk(drawn);
  };
}
