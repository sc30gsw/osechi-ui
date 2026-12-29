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
  /** How an option that the keys select is scrolled into view, `instant` unless given. */
  scrollBehavior?: MaybeAccessor<ScrollBehavior | undefined>;
};

export function createDropdownStore(options: DropdownStoreOptions): ComboboxStore {
  return createCombobox({
    opened: () => access(options.dropdownOpened),
    get defaultOpened() {
      return options.defaultDropdownOpened;
    },
    onDropdownOpen: (eventSource) => options.onDropdownOpen?.(eventSource),
    onDropdownClose: (eventSource) => options.onDropdownClose?.(eventSource),
    scrollBehavior: () => access(options.scrollBehavior),
  });
}
