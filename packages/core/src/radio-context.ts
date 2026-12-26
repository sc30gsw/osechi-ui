import { createContext, useContext } from "solid-js";
import type { RadioSize, RadioValue } from "#/src/radio-types.ts";

export type JoiningCard = {
  readonly checked: () => boolean;
  readonly disabled: () => boolean;
};

type RadioGroupContextValue = {
  readonly has: (value: unknown) => boolean;
  readonly disabled: () => boolean;
  readonly name: () => string;
  readonly press: (value: RadioValue) => void;
  readonly size: () => RadioSize | null | undefined;
  readonly join: (card: JoiningCard) => {
    readonly ref: (element: HTMLButtonElement) => void;
    readonly tabindex: () => 0 | -1;
  };
};

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export const useRadioGroup = () => useContext(RadioGroupContext);

type RadioCardContextValue = { readonly checked: () => boolean };

export const RadioCardContext = createContext<RadioCardContextValue | null>(null);

export const useRadioCard = () => useContext(RadioCardContext);
