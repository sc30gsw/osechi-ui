import type { InputWrapperOrderItem } from "#/src/input-wrapper-content.tsx";

export type InputContext = {
  /** Whether a description or a message of the `Input.Wrapper` around the input lies above it, and `undefined` with no `Input.Wrapper`. */
  readonly offsetTop: boolean | undefined;
  /** Whether a description or a message of the `Input.Wrapper` around the input lies below it, and `undefined` with no `Input.Wrapper`. */
  readonly offsetBottom: boolean | undefined;
};

export function inputOffsets(
  order: readonly InputWrapperOrderItem[],
  shown: { readonly [Item in "description" | "error"]: boolean },
): { readonly [Side in keyof InputContext]: boolean } {
  const input = order.indexOf("input");
  const holdsText = (items: readonly InputWrapperOrderItem[]) =>
    items.some((item) => (item === "description" || item === "error") && shown[item]);
  return {
    offsetTop: holdsText(order.slice(0, input)),
    offsetBottom: holdsText(order.slice(input + 1)),
  };
}
