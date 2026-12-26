import { createContext, useContext } from "solid-js";
import type { CheckboxSize, CheckboxValue } from "#/src/checkbox-types.ts";

type CheckboxGroupContextValue = {
  readonly has: (value: unknown) => boolean;
  readonly locks: (value: unknown) => boolean;
  readonly press: (value: CheckboxValue) => void;
  readonly size: () => CheckboxSize | null | undefined;
};

export const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

export const useCheckboxGroup = () => useContext(CheckboxGroupContext);

type CheckboxCardContextValue = {
  readonly checked: () => boolean;
  readonly indeterminate: () => boolean | undefined;
};

export const CheckboxCardContext = createContext<CheckboxCardContextValue | null>(null);

export const useCheckboxCard = () => useContext(CheckboxCardContext);
