import { createContext, untrack, useContext } from "solid-js";

type InputContextValue = {
  readonly size: () => unknown;
};

const InputContext = createContext<InputContextValue | null>(null);

export function useInput(): InputContextValue | null {
  return useContext(InputContext);
}

/**
 * Runs `make` under an owner that provides `value` as the input context, so the elements it
 * creates, such as an Input's sections, read the Input they sit in.
 */
export function madeInInput<Made>(value: InputContextValue, make: () => Made): Made {
  const made: Made[] = [];
  const provided: unknown = InputContext({
    value,
    get children() {
      made.push(make());
      return undefined;
    },
  });
  if (typeof provided === "function") untrack(() => provided());
  const [first] = made;
  if (made.length !== 1 || first === undefined) {
    throw new Error("madeInInput: the input context ran what it was given other than once.");
  }
  return first;
}
