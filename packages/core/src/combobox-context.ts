import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import type { ComboboxSize } from "#/src/combobox-sizes.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import type { ComboboxOptionProps } from "#/src/ComboboxOption.tsx";

export type ComboboxPart =
  | "options"
  | "dropdown"
  | "option"
  | "search"
  | "empty"
  | "footer"
  | "header"
  | "group"
  | "groupLabel";

export type ComboboxContextValue = {
  readonly store: ComboboxStore;
  readonly size: () => ComboboxSize | undefined;
  readonly dropdownPadding: () => string | number | undefined;
  readonly floatingHeight: () => "viewport" | undefined;
  readonly readOnly: () => boolean;
  readonly resetsOnOptionHover: () => boolean;
  readonly submit: (value: ComboboxOptionValue, props: ComboboxOptionProps) => void;
  readonly heardEscapeInTheDropdown: () => void;
  readonly carried: Carrier<ComboboxPart>;
};

export const ComboboxContext = createContext<ComboboxContextValue | null>(null);

export function useCombobox(part: string): ComboboxContextValue {
  const context = useContext(ComboboxContext);
  if (context === null) throw new Error(`${part} must be rendered inside Combobox.`);
  return context;
}
