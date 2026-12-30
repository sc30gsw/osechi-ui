import { createUncontrolled } from "@osechi/primitives";
import { isServer } from "@solidjs/web";
import { type Accessor, createSignal, latest, onCleanup, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { listBeside } from "#/src/combobox-listed.ts";
import { landUserPress } from "#/src/shown-value.ts";

/** @public */
export type ComboboxDropdownEventSource = "keyboard" | "mouse" | "unknown";

/** @public */
export type ComboboxStore = {
  readonly dropdownOpened: Accessor<boolean>;
  /** Whether the dropdown is open at the call, without being tracked. */
  isDropdownOpened: () => boolean;
  /** Opens the dropdown. Does nothing while it is open. */
  openDropdown: (eventSource?: ComboboxDropdownEventSource) => void;
  /** Closes the dropdown. Does nothing while it is closed. */
  closeDropdown: (eventSource?: ComboboxDropdownEventSource) => void;
  toggleDropdown: (eventSource?: ComboboxDropdownEventSource) => void;
  /** The index the arrow keys move from, `-1` for none. */
  readonly selectedOptionIndex: Accessor<number>;
  /** The same index as it is at the call, before the page has updated and without being tracked. In a `createVirtualizedCombobox` store it is the index last asked for, until the page has updated. */
  getSelectedOptionIndex: () => number;
  /** The `id` of the selected option, `null` for none. The target names it in `aria-activedescendant` while the dropdown is open. */
  readonly selectedOptionId: Accessor<string | null>;
  /** The same `id` as it is at the call, before the page has updated and without being tracked. */
  getSelectedOptionId: () => string | null;
  /** Selects the option at an index and gives its `id`, or `null` when it is disabled or not there. An index past the end is the first option, one below 0 the last. On a disabled option, the arrow keys of a `createCombobox` store then move from that index; a `createVirtualizedCombobox` store keeps the index it had. */
  selectOption: (index: number) => string | null;
  /** Selects the option with `active`, or that at index 0 when none has it. */
  selectActiveOption: () => string | null;
  /** Selects the first option that is not disabled. */
  selectFirstOption: () => string | null;
  /** Selects the last option that is not disabled. */
  selectLastOption: () => string | null;
  /** Selects the next option that is not disabled. */
  selectNextOption: () => string | null;
  /** Selects the previous option that is not disabled. */
  selectPreviousOption: () => string | null;
  /** Leaves no option selected: the index is `-1`. */
  resetSelectedOption: () => void;
  /** Submits the selected option, as Enter does. A `createCombobox` store clicks its element; a `createVirtualizedCombobox` store calls `onSelectedOptionSubmit`. */
  clickSelectedOption: () => void;
  /** Sets the index after the options change: to a number at once, or, once the page has updated, to that of the `selected` or the `active` option. `selected` unless given. For `active`, an option selected in between stays. A `createVirtualizedCombobox` store asks for a number or the `active` index at once, leaves `selected` to the app, and scrolls nothing. A later call with one of the two takes the place of one that waits, unless it has `skipIfPending`. */
  updateSelectedOptionIndex: (
    target?: "active" | "selected" | number,
    options?: { readonly scrollIntoView?: boolean; readonly skipIfPending?: boolean },
  ) => void;
  /** The `id` of `Combobox.Options`, `null` while it is not on the page. */
  readonly listId: Accessor<string | null>;
  /** The same `id` as it is at the call, without being tracked. */
  getListId: () => string | null;
  /** Names the list of options, `null` for none. `Combobox.Options` calls it as it comes and goes. */
  setListId: (id: string | null) => void;
  /** The target. `Combobox.Target` and `Combobox.EventsTarget` give it. */
  readonly target: Accessor<HTMLElement | undefined>;
  /** The `ref` of the target, for an element that is in neither of them. */
  targetRef: (element: HTMLElement) => void;
  /** Focuses the target once the page has updated. */
  focusTarget: () => void;
  /** The search field. `Combobox.Search` gives it. */
  readonly searchInput: Accessor<HTMLInputElement | undefined>;
  /** The `ref` of a search field that is no `Combobox.Search`. */
  searchRef: (element: HTMLInputElement) => void;
  /** Focuses the search field once the page has updated. */
  focusSearchInput: () => void;
};

/** @public */
export type ComboboxDropdownOptions = {
  /** Whether the dropdown starts open while `opened` is not given. */
  defaultOpened?: boolean;
  /** Whether the dropdown is open. Giving it makes the store controlled. */
  opened?: MaybeAccessor<boolean | undefined>;
  /** Called with the state each open or close asks for. */
  onOpenedChange?: (opened: boolean) => void;
  /** Called when the store opens the dropdown, or asks the app to while `opened` is given, with what asked. */
  onDropdownOpen?: (eventSource: ComboboxDropdownEventSource) => void;
  /** Called when the store closes the dropdown, or asks the app to while `opened` is given, with what asked. */
  onDropdownClose?: (eventSource: ComboboxDropdownEventSource) => void;
};

type AroundTheOptions = Pick<
  ComboboxStore,
  | "dropdownOpened"
  | "isDropdownOpened"
  | "openDropdown"
  | "closeDropdown"
  | "toggleDropdown"
  | "listId"
  | "getListId"
  | "setListId"
  | "target"
  | "targetRef"
  | "focusTarget"
  | "searchInput"
  | "searchRef"
  | "focusSearchInput"
>;

export function createWaitsForTheUpdate(): (run: () => void) => void {
  const waiting = new Set<ReturnType<typeof setTimeout>>();
  onCleanup(() => {
    for (const timer of waiting) clearTimeout(timer);
    waiting.clear();
  });
  return (run) => {
    const timer = setTimeout(() => {
      waiting.delete(timer);
      run();
    });
    waiting.add(timer);
  };
}

type Kept<T> = {
  readonly shown: Accessor<T>;
  readonly now: () => T;
  readonly keep: (value: T) => void;
};

export function createKept<T extends string | number | object | null | undefined>(
  first: T,
): Kept<T> {
  const [shown, show] = createSignal<{ readonly value: T }>({ value: first }, { ownedWrite: true });
  let now = first;
  return {
    shown: () => latest(shown).value,
    now: () => now,
    keep: (value) => {
      if (Object.is(value, now)) return;
      now = value;
      if (!isServer) show({ value });
    },
  };
}

type Close = ComboboxStore["closeDropdown"];

const closesApart = new WeakMap<Close, () => void>();

export function closeApartFromTheChoice({ closeDropdown }: Pick<ComboboxStore, "closeDropdown">) {
  (closesApart.get(closeDropdown) ?? closeDropdown)();
}

export function createStoreAroundTheOptions(
  options: ComboboxDropdownOptions,
  afterTheUpdate: (run: () => void) => void,
): AroundTheOptions & { readonly list: () => HTMLElement | undefined } {
  const [onceLoaded, setOpened, controlled] = createUncontrolled({
    value: () => access(options.opened),
    defaultValue: () => options.defaultOpened,
    finalValue: false,
    onChange: (_: boolean, tell: () => void) => tell(),
  });
  let disposed = false;
  onCleanup(() => {
    disposed = true;
  });
  const listId = createKept<string | null>(null);
  const target = createKept<HTMLElement | undefined>(undefined);
  const searchInput = createKept<HTMLInputElement | undefined>(undefined);
  const dropdownOpened = () => latest(onceLoaded);
  const openedNow = () => untrack(dropdownOpened);
  const ask = (opened: boolean, eventSource: ComboboxDropdownEventSource, before?: () => void) => {
    const isHeldThere = untrack(controlled) && openedNow() === opened;
    if (disposed || isHeldThere) return;
    const isAlreadySo = openedNow() === opened;
    const { onOpenedChange, onDropdownOpen, onDropdownClose } = untrack(() => ({
      onOpenedChange: options.onOpenedChange,
      onDropdownOpen: options.onDropdownOpen,
      onDropdownClose: options.onDropdownClose,
    }));
    const tell = () => {
      onOpenedChange?.(opened);
      if (opened) onDropdownOpen?.(eventSource);
      else onDropdownClose?.(eventSource);
    };
    before?.();
    if (!disposed) setOpened(opened, tell);
    else if (!isAlreadySo) tell();
  };
  const closeDropdown: Close = (eventSource = "unknown") => ask(false, eventSource);
  closesApart.set(closeDropdown, () => ask(false, "unknown", landUserPress));
  return {
    dropdownOpened,
    isDropdownOpened: openedNow,
    openDropdown: (eventSource = "unknown") => ask(true, eventSource),
    closeDropdown,
    toggleDropdown: (eventSource = "unknown") => ask(!openedNow(), eventSource),
    listId: listId.shown,
    getListId: listId.now,
    setListId: listId.keep,
    target: target.shown,
    targetRef: target.keep,
    focusTarget: () => afterTheUpdate(() => target.now()?.focus()),
    searchInput: searchInput.shown,
    searchRef: searchInput.keep,
    focusSearchInput: () => afterTheUpdate(() => searchInput.now()?.focus()),
    list: () => listBeside(target.now(), listId.now()),
  };
}
