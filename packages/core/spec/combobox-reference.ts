import { expect, vi } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  Beside,
  Children,
  Fixture,
  FunctionEntry,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

export const comboboxReference = {
  props: [
    "store",
    "onOptionSubmit",
    "onClose",
    "onDismiss",
    "size",
    "dropdownPadding",
    "resetSelectionOnOptionHover",
    "readOnly",
    "floatingHeight",
    "position",
    "middlewares",
    "width",
    "keepMounted",
    "withinPortal",
    "transitionProps",
    "children",
  ],
  parts: [
    "options",
    "dropdown",
    "option",
    "search",
    "empty",
    "footer",
    "header",
    "group",
    "groupLabel",
  ],
  variables: [
    "--combobox-option-fz",
    "--combobox-option-padding",
    "--combobox-padding",
    "--combobox-chevron-size",
    "--combobox-chevron-color",
  ],
  exports: [
    "ComboboxTarget",
    "ComboboxEventsTarget",
    "ComboboxDropdownTarget",
    "ComboboxDropdown",
    "ComboboxOptions",
    "ComboboxOption",
    "ComboboxGroup",
    "ComboboxSearch",
    "ComboboxEmpty",
    "ComboboxHeader",
    "ComboboxFooter",
    "ComboboxChevron",
    "ComboboxClearButton",
    "ComboboxHiddenInput",
    "createCombobox",
    "createVirtualizedCombobox",
    "createComboboxTargetProps",
  ],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

export type ComboboxEntry = FunctionEntry<typeof comboboxReference>;

export const holds = (entry: Omit<ComboboxEntry, "status">): ComboboxEntry => ({
  ...entry,
  status: "holds",
});

const nothing = () => {};

export type ExportsOfTheLibrary = typeof Library;

export const heldOpen: Library.ComboboxStore = {
  dropdownOpened: () => true,
  isDropdownOpened: () => true,
  openDropdown: nothing,
  closeDropdown: nothing,
  toggleDropdown: nothing,
  selectedOptionIndex: () => -1,
  getSelectedOptionIndex: () => -1,
  selectedOptionId: () => null,
  getSelectedOptionId: () => null,
  selectOption: () => null,
  selectActiveOption: () => null,
  selectFirstOption: () => null,
  selectLastOption: () => null,
  selectNextOption: () => null,
  selectPreviousOption: () => null,
  resetSelectedOption: nothing,
  clickSelectedOption: nothing,
  updateSelectedOptionIndex: nothing,
  listId: () => null,
  getListId: () => null,
  setListId: nothing,
  target: () => undefined,
  targetRef: nothing,
  focusTarget: nothing,
  searchInput: () => undefined,
  searchRef: nothing,
  focusSearchInput: nothing,
};

const place = {
  position: "fixed",
  left: "150px",
  top: "200px",
  width: "200px",
  height: "40px",
} as const;

export const field = (props: Props = {}): Node<"Box"> =>
  unbuilt("Box", { component: "input", "aria-label": "Fruit", style: place, ...props });

export const pickButton = (props: Props = {}): Node<"Box"> =>
  unbuilt("Box", { component: "button", type: "button", style: place, ...props }, "Pick");

export const option = (value: string, props: Props = {}): Node<"ComboboxOption"> =>
  unbuilt("ComboboxOption", { value, ...props }, value);

export const fruit = ["Apple", "Banana", "Cherry"] as const;

export const search = (props: Props = {}): Node<"ComboboxSearch"> =>
  unbuilt("ComboboxSearch", { "aria-label": "Search", ...props });

type Around = {
  readonly target?: Node<"Box">;
  readonly ofTarget?: Props;
  readonly before?: Extract<Children, readonly unknown[]>;
  readonly ofDropdown?: Props;
  readonly ofOptions?: Props;
  readonly options?: Children;
};

export function combobox(
  props: Props = {},
  {
    target = field(),
    ofTarget = {},
    before = [],
    ofDropdown = {},
    ofOptions = {},
    options = fruit.map((name) => option(name)),
  }: Around = {},
): Node<"Combobox"> {
  return unbuilt("Combobox", { withinPortal: false, ...props }, [
    unbuilt("ComboboxTarget", ofTarget, [target]),
    unbuilt("ComboboxDropdown", ofDropdown, [
      ...before,
      unbuilt("ComboboxOptions", { "aria-label": "Fruit", ...ofOptions }, options),
    ]),
  ]);
}

export const page = fixture("Box", {}, "Page");

export type StoreOptions = NonNullable<Parameters<typeof Library.createCombobox>[0]>;

export type Shown = Rendered & {
  readonly store: Library.ComboboxStore;
  readonly shown: Beside;
};

export function withStore(
  rendered: Rendered,
  options: StoreOptions = {},
  shows: (store: Library.ComboboxStore) => Fixture = (store) => combobox({ store }),
): Shown {
  const { createCombobox } = rendered.exports as unknown as typeof Library;
  const store = rendered.inside(() => createCombobox(options));
  return { ...rendered, store, shown: rendered.beside(shows(store)) };
}

export const listOf = ({ at }: Pick<Rendered, "at">) => at({ of: "ComboboxOptions", part: "root" });

export const dropdownOf = ({ at }: Pick<Rendered, "at">) =>
  at({ of: "ComboboxDropdown", part: "root" });

export const optionsOf = ({ all }: Pick<Rendered, "all">) =>
  all({ of: "ComboboxOption", part: "root" });

export function targetOf({ container }: Pick<Rendered, "container">): HTMLElement {
  const target = container.querySelector<HTMLElement>("input, button");
  if (target === null) throw new Error("The fixture holds no target.");
  return target;
}

export function optionAt(rendered: Pick<Rendered, "all">, place: number): HTMLElement {
  const found = optionsOf(rendered)[place];
  if (found === undefined) throw new Error(`There is no option ${place}.`);
  return found;
}

export const marked = (rendered: Pick<Rendered, "all">) =>
  optionsOf(rendered).flatMap((each, place) =>
    each.hasAttribute("data-combobox-selected") ? [place] : [],
  );

export const isShown = (rendered: Pick<Rendered, "all">): boolean =>
  rendered
    .all({ of: "ComboboxDropdown", part: "root" })
    .some((dropdown) => dropdown.matches(":popover-open") && dropdown.checkVisibility());

export const soon = (check: () => void) => vi.waitFor(check);

export const shows = (rendered: Pick<Rendered, "all">, is = true) =>
  soon(() => expect(isShown(rendered), "the dropdown is shown").toBe(is));

export const once = () => new Promise<void>((done) => setTimeout(done));

const codes: Readonly<Record<string, string>> = { " ": "Space" };

export function key(
  target: HTMLElement,
  name: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: name,
    code: codes[name] ?? name,
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}
