import { createContext, createMemo, useContext } from "solid-js";
import type { InputFieldProps } from "#/src/input-field-props.ts";

type InputContextValue = {
  readonly size: () => InputFieldProps["size"];
};

const InputContext = createContext<InputContextValue | null>(null);

export function useInput(): InputContextValue | null {
  return useContext(InputContext);
}

export function madeInInput<Made>(value: InputContextValue, make: () => Made): Made {
  const made: Made[] = [];
  const provided: unknown = InputContext({
    value,
    get children() {
      made.push(make());
      return undefined;
    },
  });
  createMemo(() => (typeof provided === "function" ? provided() : provided));
  const [first] = made;
  if (made.length !== 1 || first === undefined) {
    throw new Error("madeInInput: the input context ran what it was given other than once.");
  }
  return first;
}
