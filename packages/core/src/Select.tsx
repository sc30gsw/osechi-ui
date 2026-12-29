import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, latest, untrack } from "solid-js";
import { parsedComboboxData, type ComboboxData } from "#/src/combobox-data.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { closeApartFromTheChoice } from "#/src/combobox-store.ts";
import { createSelect, type SelectStore, type SelectStoreOptions } from "#/src/create-select.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { editOf } from "#/src/field-edit.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { type HiddenInputProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import {
  createOptionField,
  dropdownClasses,
  optionFieldDefaults,
  optionFieldKeys,
  type OptionFieldOwnProps,
  WithOptions,
} from "#/src/option-field.tsx";
import type { RenderedOption } from "#/src/options-dropdown.tsx";
import {
  filteredByLabel,
  lookupOf,
  optionLabelled,
  type OptionsFilter,
} from "#/src/options-filter.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { answerToEdit, valueOnceSubmitted } from "#/src/select-states.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
  dropdown: {},
  options: {},
  option: {},
  empty: {},
  group: {},
  groupLabel: {},
});

export type SelectProps<Value extends ComboboxOptionValue = string> = ElementProps<
  "input",
  typeof styles,
  OptionFieldOwnProps & {
    children?: never;
    readonly?: never;
    /** The options: values, `{ value, label, disabled }` items, or groups of them. Each value may be there once. */
    data?: ComboboxData<Value, JSX.Element>;
    /** The value of the chosen option, `null` for none. A choice the app does not take is undone. */
    value?: Value | null;
    /** The value it starts with when no `value` is given, `null` for none. */
    defaultValue?: Value | null;
    /** Called with the new value and its option, both `null` when nothing is chosen any more. */
    onChange?: SelectStoreOptions<Value>["onChange"];
    /** Lets the user type in the field to find an option. */
    searchable?: boolean;
    /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
    searchValue?: string;
    /** The text the field starts with when no `searchValue` is given, until the user leaves the field or chooses. */
    defaultSearchValue?: string;
    /** Called with the text the field is to show, as the user types and as the label of the value takes its place again. */
    onSearchChange?: (value: string) => void;
    /** Gives the options to show for the text, with their groups. Without it, those whose label has the text, whatever its case. */
    filter?: OptionsFilter<Value, JSX.Element>;
    /** Shown in the dropdown while it has no option. Without it, a dropdown with no option is not shown. */
    nothingFoundMessage?: JSX.Element;
    /** Pressing the chosen option again leaves nothing chosen. */
    allowDeselect?: boolean;
    /** The colour of the chevron: a key of the theme's colours or any CSS colour. */
    chevronColor?: OsechiColor;
    /** Marks the chosen option with a tick. */
    withCheckIcon?: boolean;
    /** The side of the label the tick is on. */
    checkIconPosition?: "left" | "right";
    /** Keeps room for the tick on every option, so that the labels line up. */
    withAlignedLabels?: boolean;
    /** Renders the content of an option in place of its label and tick. */
    renderOption?: (rendered: RenderedOption<Value>) => JSX.Element;
    /** Called with the value of the option that is pressed, or that Enter chooses, before `onChange`. */
    onOptionSubmit?: (value: Value) => void;
    /** Opens the dropdown when a `searchable` field takes the focus. */
    openOnFocus?: boolean;
    /** The props of the hidden input that a form sends, without `prop:` keys. */
    hiddenInputProps?: Omit<HiddenInputProps, "type" | "value">;
    /** The store of `createSelect`. It keeps the value, the text and the dropdown, in place of the props that give them or hear of them. It is read once. */
    store?: SelectStore<Value> | null;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<SelectProps>(
  "Select",
  inputFamily,
)({
  ...optionFieldDefaults,
  allowDeselect: true,
  checkIconPosition: "left",
  rightSectionPointerEvents: "none",
  searchable: false,
  withAlignedLabels: false,
  withCheckIcon: true,
});

const ownKeys = [
  ...optionFieldKeys,
  "allowDeselect",
  "checkIconPosition",
  "chevronColor",
  "defaultSearchValue",
  "form",
  "hiddenInputProps",
  "name",
  "nothingFoundMessage",
  "onSearchChange",
  "searchValue",
  "searchable",
  "withAlignedLabels",
  "withCheckIcon",
] as const;

const isChosen = (value: unknown) => value !== null;

export function Select<Value extends ComboboxOptionValue = string>(rawProps: SelectProps<Value>) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("Select", styles, props, {
    keep: ownKeys,
    wraps: Object.keys(InputBase.classes),
  });
  const ownStore = createSelect<Value>({
    value: () => props.value,
    get defaultValue() {
      return props.defaultValue ?? null;
    },
    onChange: (value, option) => props.onChange?.(value, option),
    searchValue: () => props.searchValue,
    get defaultSearchValue() {
      return props.defaultSearchValue;
    },
    onSearchChange: (text) => props.onSearchChange?.(text),
    dropdownOpened: () => props.dropdownOpened,
    get defaultDropdownOpened() {
      return props.defaultDropdownOpened;
    },
    get onDropdownOpen() {
      return props.onDropdownOpen;
    },
    get onDropdownClose() {
      return props.onDropdownClose;
    },
    scrollBehavior: () => props.scrollBehavior,
  });
  const store = untrack(() => props.store) ?? ownStore;

  const data = createMemo(() => parsedComboboxData(props.data));
  const lookup = createMemo(() => lookupOf(data()));
  const lookupNow = () => ifLoaded(lookup);
  const atTheStart = lookupNow();
  if (atTheStart !== undefined) store.registerOptions(atTheStart);
  createEffect(lookup, (options) => {
    store.registerOptions(options);
  });

  const isFiltered = () => props.searchable && store.valueOption()?.label !== store.search();
  const shown = createMemo(() =>
    (props.filter ?? filteredByLabel)({
      options: data(),
      search: isFiltered() ? store.search() : "",
      limit: props.limit ?? Infinity,
    }),
  );

  const submit = (value: Value) => {
    props.onOptionSubmit?.(value);
    const next = valueOnceSubmitted(store.getValue(), value, props.allowDeselect);
    if (next !== store.getValue()) store.setValue(next);
    store.resetSearch();
    closeApartFromTheChoice(store);
  };
  const hearEdit = (event: InputEvent & { readonly currentTarget: HTMLInputElement }) => {
    const { value: text } = event.currentTarget;
    const named = optionLabelled(lookupNow() ?? new Map<Value, never>(), text);
    const answer = answerToEdit(editOf(event, event.currentTarget), {
      searchable: props.searchable,
      readOnly: props.readOnly,
      named: named !== undefined,
    });
    if (answer === "choose" && named !== undefined) {
      if (named.value !== store.getValue()) store.setValue(named.value, named);
      store.resetSearch();
      store.closeDropdown();
    }
    if (answer !== "search") return;
    store.setSearch(text);
    store.resetSelectedOption();
    store.openDropdown("keyboard");
  };

  const field = createOptionField({
    of: props,
    store,
    text: () => store.search(),
    takesText: () => props.searchable,
    hasValue: () => isChosen(store.value()),
    onEdited: hearEdit,
    onEmptied: () => {
      store.setValue(null);
      store.resetSearch();
    },
    onLeft: store.resetSearch,
  });

  return (
    <WithOptions
      field={field}
      part={part}
      data={latest(shown)}
      look={props}
      isChecked={(value) => value === store.value()}
      nothingFoundMessage={props.nothingFoundMessage}
      onSubmitted={submit}
      hiddenInput={
        <ComboboxHiddenInput
          name={props.name}
          form={props.form}
          disabled={props.disabled}
          {...props.hiddenInputProps}
          value={store.value()}
        />
      }
    >
      <InputBase {...root} {...field.input} />
    </WithOptions>
  );
}

Select.classes = {
  ...stableClassesLike("Select", InputBase.classes),
  ...dropdownClasses("Select"),
};
Select.extend = extend<SelectProps>;
Select.withProps = withProps(Select);
