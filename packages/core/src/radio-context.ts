import { createContext, useContext } from "solid-js";
import type { CardsOfAGroup } from "#/src/radio-arrows.ts";
import type { RadioSize, RadioValue } from "#/src/radio-types.ts";

type RadioGroupContextValue = {
  readonly has: (value: unknown) => boolean;
  readonly disabled: () => boolean;
  readonly name: () => string;
  readonly press: (value: RadioValue | undefined) => void;
  readonly size: () => RadioSize | null | undefined;
  readonly join: (value: () => RadioValue | undefined) => CardsOfAGroup & {
    readonly ref: (element: HTMLButtonElement) => void;
    readonly tabindex: () => 0 | -1;
  };
};

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export const useRadioGroup = () => useContext(RadioGroupContext);

type RadioCardContextValue = { readonly checked: () => boolean };

export const RadioCardContext = createContext<RadioCardContextValue | null>(null);

export const useRadioCard = () => useContext(RadioCardContext);
