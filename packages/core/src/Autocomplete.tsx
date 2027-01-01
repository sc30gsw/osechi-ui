import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, latest, untrack } from "solid-js";
import { type ComboboxData, parsedComboboxData } from "#/src/combobox-data.ts";
import { closeApartFromTheChoice } from "#/src/combobox-store.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import {
  type AutocompleteStore,
  type AutocompleteStoreOptions,
  createAutocomplete,
} from "#/src/create-autocomplete.ts";
import { editOf } from "#/src/field-edit.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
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
  assertDistinctValues,
  filteredByLabel,
  itemsOf,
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

export type AutocompleteProps = ElementProps<
  "input",
  typeof styles,
  OptionFieldOwnProps & {
    children?: never;
    readonly?: never;
    /** The options: values, `{ value, label, disabled }` items, or groups of them. Each value may be there once. */
    data?: ComboboxData<ComboboxOptionValue, JSX.Element>;
    /** The text in the field. While it is given, the app keeps it and `onChange` asks for each change. */
    value?: string;
    /** The text the field starts with when no `value` is given. */
    defaultValue?: string;
    /** Called with the new text, typed or the label of the option that was chosen. */
    onChange?: AutocompleteStoreOptions["onChange"];
    /** Gives the options to show for the text, with their groups. Without it, those whose label has the text, whatever its case. */
    filter?: OptionsFilter<ComboboxOptionValue, JSX.Element>;
    /** Renders the content of an option in place of its label. */
    renderOption?: (rendered: RenderedOption<ComboboxOptionValue>) => JSX.Element;
    /** Called with the value of the option that is pressed, or that Enter or `autoSelectOnBlur` chooses, before `onChange`. */
    onOptionSubmit?: (value: ComboboxOptionValue) => void;
    /** The store of `createAutocomplete`, read once. The props that are also options of `createAutocomplete`, from `value` and `onChange` to `scrollBehavior`, then do nothing: give them to `createAutocomplete`. */
    store?: AutocompleteStore | null;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<AutocompleteProps>(
  "Autocomplete",
  inputFamily,
)({ ...optionFieldDefaults });

export function Autocomplete(rawProps: AutocompleteProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("Autocomplete", styles, props, {
    keep: [...optionFieldKeys, "autoSelectOnBlur"],
    wraps: Object.keys(InputBase.classes),
  });
  const store = untrack(() => props.store) ?? createAutocomplete(props);

  const data = createMemo(() => {
    const options = parsedComboboxData(props.data);
    assertDistinctValues(options);
    return options;
  });
  const shown = createMemo(() =>
    (props.filter ?? filteredByLabel)({
      options: data(),
      search: store.value(),
      limit: props.limit ?? Infinity,
    }),
  );
  const write = (text: string) => {
    store.resetSelectedOption();
    store.setValue(text);
  };

  const field = createOptionField({
    of: props,
    store,
    text: () => store.value(),
    takesText: () => true,
    isSearching: () => true,
    withChevron: false,
    hasValue: () => store.value().length > 0,
    onEdited: (event) => {
      const { value: text } = event.currentTarget;
      if (props.readOnly || text === store.getValue()) return false;
      write(text);
      if (editOf(event, event.currentTarget) !== "written") store.openDropdown("keyboard");
      return true;
    },
    onEmptied: () => write(""),
  });

  return (
    <WithOptions
      field={field}
      part={part}
      data={latest(shown)}
      look={{ renderOption: props.renderOption }}
      onSubmitted={(value) => {
        const option = ifLoaded(() => itemsOf(latest(shown)).find((item) => item.value === value));
        props.onOptionSubmit?.(value);
        if (option !== undefined) write(option.label);
        closeApartFromTheChoice(store);
      }}
    >
      <InputBase {...root} {...field.input} />
    </WithOptions>
  );
}

Autocomplete.classes = {
  ...stableClassesLike("Autocomplete", InputBase.classes),
  ...dropdownClasses("Autocomplete"),
};
Autocomplete.extend = extend<AutocompleteProps>;
Autocomplete.withProps = withProps(Autocomplete);
