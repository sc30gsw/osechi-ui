import { access, type MaybeAccessor } from "#/src/access.ts";
import type { ComboboxDropdownEventSource, ComboboxStore } from "#/src/combobox-store.ts";
import { createCombobox } from "#/src/create-combobox.ts";

export type DropdownStoreOptions = {
  /** Whether the dropdown is open. While it is given, the app keeps it. */
  dropdownOpened?: MaybeAccessor<boolean | undefined>;
  /** Whether the dropdown starts open while `dropdownOpened` is not given. */
  defaultDropdownOpened?: boolean;
  /** Called when the dropdown opens, or is to open while `dropdownOpened` is given, with what asked. */
  onDropdownOpen?: (eventSource: ComboboxDropdownEventSource) => void;
  /** Called when the dropdown closes, or is to close while `dropdownOpened` is given, with what asked. */
  onDropdownClose?: (eventSource: ComboboxDropdownEventSource) => void;
  /** How a selected option is scrolled into view, the chosen one as the dropdown opens included. `instant` unless given. */
  scrollBehavior?: MaybeAccessor<ScrollBehavior | undefined>;
};

export function createDropdownStore(options: DropdownStoreOptions): ComboboxStore {
  return createCombobox({
    opened: () => access(options.dropdownOpened),
    get defaultOpened() {
      return options.defaultDropdownOpened;
    },
    get onDropdownOpen() {
      return options.onDropdownOpen;
    },
    get onDropdownClose() {
      return options.onDropdownClose;
    },
    scrollBehavior: () => access(options.scrollBehavior),
  });
}
