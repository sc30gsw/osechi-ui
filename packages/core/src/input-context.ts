import { createContext, useContext } from "solid-js";

type InputContextValue = {
  readonly size: () => unknown;
};

export const InputContext = createContext<InputContextValue | null>(null);

export function useInput(): InputContextValue | null {
  return useContext(InputContext);
}
