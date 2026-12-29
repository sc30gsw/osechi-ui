import { createUncontrolled } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createUniqueId, latest, Show } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { type ComboboxData, parsedComboboxData } from "#/src/combobox-data.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { ComboboxPopoverContext } from "#/src/combobox-popover-context.ts";
import { ComboboxPopoverTarget } from "#/src/combobox-popover-target.tsx";
import { closeApartFromTheChoice, createKept } from "#/src/combobox-store.ts";
import { Combobox, type ComboboxProps } from "#/src/combobox.tsx";
import { ComboboxSearch } from "#/src/ComboboxSearch.tsx";
import { createDropdownStore, type DropdownStoreOptions } from "#/src/dropdown-store.ts";
import type { HiddenInputProps } from "#/src/input-field-props.ts";
import { createMarkOnceChanged, createMarkOnOpening } from "#/src/option-marks.ts";
import { OptionsDropdown, type RenderedOption } from "#/src/options-dropdown.tsx";
import { assertDistinctValues, filteredByLabel, type OptionsFilter } from "#/src/options-filter.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import { partClass, type PartStyling, partStyle } from "#/src/part-sources.ts";
import { useStaticClasses } from "#/src/static-classes.ts";
import { useTheme } from "#/src/theme-context.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";
import { valueOnceSubmitted } from "#/src/select-states.ts";
import { stableClass } from "#/src/stable-class.ts";

const parts = ["dropdown", "options", "option", "search", "empty", "group", "groupLabel"] as const;

type Part = (typeof parts)[number];

/** @public */
export type ComboboxPopoverValue<
  Multiple extends boolean = false,
  Value extends ComboboxOptionValue = string,
> = Multiple extends true ? readonly Value[] : Value | null;

type ComboboxPopoverOwnProps<Multiple extends boolean, Value extends ComboboxOptionValue> = Omit<
  DropdownStoreOptions,
  "dropdownOpened" | "scrollBehavior"
> & {
  /** Lets the user choose several options. The dropdown then stays open after a choice, and the value is a list. */
  multiple?: Multiple;
  /** The value of the chosen option, `null` for none, or with `multiple` the list of the chosen values. While it is given, the app keeps it and `onChange` asks for each change. */
  value?: ComboboxPopoverValue<Multiple, Value>;
  /** The value it starts with when no `value` is given. */
  defaultValue?: ComboboxPopoverValue<Multiple, Value>;
  /** Called with the new value. */
  onChange?: (value: ComboboxPopoverValue<Multiple, Value>) => void;
  /** The options, each a value or an object with a `value` and a `label`, and groups of them. */
  data?: ComboboxData<Value, JSX.Element>;
  /** Whether the dropdown is open. While it is given, the app keeps it. */
  dropdownOpened?: boolean;
  /** Called with the value of the option that is pressed or that Enter chooses, before `onChange`. */
  onOptionSubmit?: (value: Value) => void;
  /** The props of the `Combobox` around the target and the dropdown. */
  comboboxProps?: Omit<ComboboxProps, "children" | "store">;
  /** Puts a field over the options that looks for the text typed in it. It takes the focus when the dropdown opens. */
  searchable?: boolean;
  /** The text in the search field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
  searchValue?: string;
  /** The text the search field starts with when no `searchValue` is given. */
  defaultSearchValue?: string;
  /** Called with the text of the search field when the user types, and with an empty one after a choice. */
  onSearchChange?: (value: string) => void;
  /** The placeholder and the name of the search field. */
  searchPlaceholder?: string;
  /** Gives the options to show for the text, with their groups. Without it, those whose label has the text, whatever its case. */
  filter?: OptionsFilter<Value, JSX.Element>;
  /** The most options to show at a time. A `filter` of your own is given it and has to keep to it. */
  limit?: number;
  /** Shown in the dropdown while it has no option. */
  nothingFoundMessage?: JSX.Element;
  /** Choosing the chosen option again leaves nothing chosen. With `multiple` a second press always does. */
  allowDeselect?: boolean;
  /** Marks the chosen options with a tick. */
  withCheckIcon?: boolean;
  /** The side of the label the tick is on. */
  checkIconPosition?: "left" | "right";
  /** Keeps room for the tick on every option, so that the labels line up. */
  withAlignedLabels?: boolean;
  /** Renders the content of an option in place of its label and tick. */
  renderOption?: (rendered: RenderedOption<Value>) => JSX.Element;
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
  /** The name under which a form sends the value. */
  name?: string;
  /** The `id` of the form that sends the value, when it is not around the component. */
  form?: string;
  /** The text between the values that a form sends with `multiple`. */
  hiddenInputValuesDivider?: string;
  /** The props of the hidden input that a form sends. */
  hiddenInputProps?: Omit<HiddenInputProps, "type" | "value">;
  /** Names the target and the list. Without it, the text of the target does. */
  "aria-label"?: string;
};

/** @public */
export type ComboboxPopoverProps<
  Multiple extends boolean = false,
  Value extends ComboboxOptionValue = string,
> = ComboboxPopoverOwnProps<Multiple, Value> &
  Omit<
    StylesApiProps<Readonly<Record<Part, unknown>>, ComboboxPopoverOwnProps<Multiple, Value>>,
    "mod" | "size" | "variant"
  > & {
    /** The `ComboboxPopover.Target`, and anything beside it. */
    children?: JSX.Element;
  };

const defaults = defaultsOf<ComboboxPopoverProps<boolean>>("ComboboxPopover")({
  allowDeselect: true,
  checkIconPosition: "left",
  hiddenInputValuesDivider: ",",
  maxDropdownHeight: 220,
  multiple: false,
  searchPlaceholder: "Search...",
  searchable: false,
  selectFirstOptionOnDropdownOpen: false,
  withAlignedLabels: false,
  withCheckIcon: true,
  withScrollArea: true,
});

type Held<Value> = Value | null | readonly Value[] | undefined;

const isList = <Value,>(held: Held<Value>): held is readonly Value[] => Array.isArray(held);

/** @public */
export function ComboboxPopover<
  Multiple extends boolean = false,
  Value extends ComboboxOptionValue = string,
>(rawProps: ComboboxPopoverProps<Multiple, Value>): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const styling: PartStyling = {
    component: "ComboboxPopover",
    compiled: {},
    props,
    theme: useTheme(),
    carried: () => undefined,
    staticClasses: useStaticClasses(),
    ring: undefined,
  };
  const store = createDropdownStore(props);
  const [value, askForValue] = createUncontrolled<Held<Value>>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: null,
    onChange: (next) => props.onChange?.(next as ComboboxPopoverValue<Multiple, Value>),
  });
  const heldValue = createAskedValue(value, askForValue);
  const [search, askForSearch] = createUncontrolled<string>({
    value: () => props.searchValue,
    defaultValue: () => props.defaultSearchValue,
    finalValue: "",
    onChange: (next) => props.onSearchChange?.(next),
  });
  const heldSearch = createAskedValue(search, askForSearch);
  const writeSearch = (text: string) => {
    if (text !== heldSearch.now()) heldSearch.ask(text);
    store.resetSelectedOption();
  };

  const data = createMemo(() => {
    const options = parsedComboboxData(props.data);
    assertDistinctValues(options);
    return options;
  });
  const shown = createMemo(() =>
    (props.filter ?? filteredByLabel)({
      options: data(),
      search: props.searchable ? search() : "",
      limit: props.limit ?? Infinity,
    }),
  );
  const isSearching = () => props.searchable === true && search() !== "";
  createMarkOnOpening({
    store,
    selectsFirstOnOpen: () => props.selectFirstOptionOnDropdownOpen,
    isSearching,
  });
  createEffect(
    () => store.dropdownOpened() && props.searchable,
    (takesTheFocus) => {
      if (takesTheFocus) store.focusSearchInput();
    },
  );
  createMarkOnceChanged(() => latest(shown), { store, isSearching });

  const generatedId = createUniqueId();
  const ownTargetId = createKept<string | undefined>(undefined);
  createEffect(store.target, (target) => {
    if (target !== undefined && target.id !== generatedId) ownTargetId.keep(target.id);
  });
  const targetId = () => ownTargetId.shown() || generatedId;
  const labelledBy = () => (props["aria-label"] ? undefined : targetId());

  const isChosen = (option: Value) => {
    const held = latest(value);
    return isList(held) ? held.includes(option) : held === option;
  };
  const submit = (option: Value) => {
    props.onOptionSubmit?.(option);
    const held = heldValue.now();
    if (props.multiple) {
      const chosen = isList(held) ? held : [];
      heldValue.ask(
        chosen.includes(option) ? chosen.filter((each) => each !== option) : [...chosen, option],
      );
      store.updateSelectedOptionIndex("selected");
    } else {
      const next = valueOnceSubmitted(
        isList(held) ? null : (held ?? null),
        option,
        props.allowDeselect,
      );
      if (next !== held) heldValue.ask(next);
      closeApartFromTheChoice(store);
    }
    if (props.searchable) writeSearch("");
  };
  const onTheParts = <Look,>(lookOf: (styling: PartStyling, name: Part) => Look) =>
    Object.fromEntries(parts.map((name) => [name, lookOf(styling, name)]));

  return (
    <ComboboxPopoverContext value={{ label: () => props["aria-label"], labelledBy, targetId }}>
      <Combobox
        classes={onTheParts(partClass)}
        styles={onTheParts(partStyle)}
        attributes={props.attributes}
        unstyled={props.unstyled}
        returnFocus
        {...props.comboboxProps}
        store={store}
        onOptionSubmit={(option, given) => {
          submit(option as Value);
          props.comboboxProps?.onOptionSubmit?.(option, given);
        }}
      >
        {props.children}
        <OptionsDropdown
          data={latest(shown)}
          look={props}
          isChecked={isChosen}
          hidden={false}
          staysWhenEmpty={props.searchable}
          multiple={props.multiple}
          beforeTheList={
            <Show when={props.searchable}>
              <ComboboxSearch
                aria-label={props.searchPlaceholder}
                placeholder={props.searchPlaceholder}
                value={latest(search)}
                onInput={(event) => writeSearch(event.currentTarget.value)}
              />
            </Show>
          }
          nothingFoundMessage={props.nothingFoundMessage}
          labelledBy={labelledBy()}
          label={props["aria-label"]}
          unstyled={props.unstyled}
          withScrollArea={props.withScrollArea}
          maxDropdownHeight={props.maxDropdownHeight}
          scrollAreaProps={props.scrollAreaProps}
        />
      </Combobox>
      <ComboboxHiddenInput
        name={props.name}
        form={props.form}
        valuesDivider={props.hiddenInputValuesDivider}
        {...props.hiddenInputProps}
        value={latest(value) ?? null}
      />
    </ComboboxPopoverContext>
  );
}

ComboboxPopover.Target = ComboboxPopoverTarget;
ComboboxPopover.classes = Object.fromEntries(
  parts.map((name) => [name, stableClass("ComboboxPopover", name)]),
) as Readonly<Record<Part, string>>;
ComboboxPopover.extend = extend<ComboboxPopoverProps>;
ComboboxPopover.withProps = withProps(ComboboxPopover);
