import type { ComboboxProps } from "#/src/combobox.tsx";
import type { DropdownStoreOptions } from "#/src/dropdown-store.ts";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";

export type OptionsDropdownOwnProps = Omit<
  DropdownStoreOptions,
  "dropdownOpened" | "scrollBehavior"
> & {
  /** Whether the dropdown is open. While it is given, the app keeps it. */
  dropdownOpened?: boolean;
  /** Selects the first option when the dropdown opens, so that Enter chooses it. */
  selectFirstOptionOnDropdownOpen?: boolean;
  /** Puts the options in a `ScrollArea`, no higher than `maxDropdownHeight`. */
  withScrollArea?: boolean;
  /** The greatest height of the options, a number of pixels or any CSS length. */
  maxDropdownHeight?: string | number;
  /** The props of the `ScrollArea` around the options. */
  scrollAreaProps?: Omit<ScrollAreaAutosizeProps, "children">;
  /** How a selected option is scrolled into view, the chosen one as the dropdown opens included. `instant` unless given. */
  scrollBehavior?: ScrollBehavior;
  /** The props of the `Combobox` around the target and its dropdown. */
  comboboxProps?: Omit<ComboboxProps, "children" | "store">;
};

export const optionsDropdownDefaults = {
  maxDropdownHeight: 220,
  selectFirstOptionOnDropdownOpen: false,
  withScrollArea: true,
} as const;
