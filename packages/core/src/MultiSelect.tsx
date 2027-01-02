import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, latest, omit, untrack } from "solid-js";
import { parsedComboboxData, type ComboboxData } from "#/src/combobox-data.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import {
  createMultiSelect,
  type MultiSelectStore,
  type MultiSelectStoreOptions,
} from "#/src/create-multi-select.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { type HiddenInputProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { editOf } from "#/src/field-edit.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import { indexToErase, valuesOnceSubmitted } from "#/src/multi-select-states.ts";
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
  withoutPicked,
} from "#/src/options-filter.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createPills, PillsControl, type PillsLook, pillsLookKeys } from "#/src/pills-control.tsx";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
  pillsList: {},
  pill: {},
  inputField: {},
  dropdown: {},
  options: {},
  option: {},
  empty: {},
  group: {},
  groupLabel: {},
});

type OfTheOptionField = Omit<
  OptionFieldOwnProps,
  | "autoSelectOnBlur"
  | "defaultValue"
  | "inputSize"
  | "multiline"
  | "onChange"
  | "value"
  | "withAria"
>;

export type MultiSelectProps<Value extends ComboboxOptionValue = string> = ElementProps<
  "input",
  typeof styles,
  OfTheOptionField &
    PillsLook<Value> & {
      children?: never;
      readonly?: never;
      /** The options: values, `{ value, label, disabled }` items, or groups of them. Each value may be there once. */
      data?: ComboboxData<Value, JSX.Element>;
      /** The chosen values. A choice the app does not take is undone. */
      value?: readonly Value[];
      /** The values it starts with when no `value` is given. */
      defaultValue?: readonly Value[];
      /** Called with the new values. */
      onChange?: MultiSelectStoreOptions<Value>["onChange"];
      /** Called with a value that the user takes out, by its pill, its option or Backspace. */
      onRemove?: (value: Value) => void;
      /** The most values to choose. The options that are left are then disabled. */
      maxValues?: number;
      /** Called when the user presses an option over `maxValues`. */
      onMaxValues?: () => void;
      /** Lets the user type in the field to find an option. */
      searchable?: boolean;
      /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
      searchValue?: string;
      /** The text the field starts with when no `searchValue` is given. */
      defaultSearchValue?: string;
      /** Called with the text of the field each time it changes. */
      onSearchChange?: (value: string) => void;
      /** Empties the text of the field when an option is chosen or taken out. */
      clearSearchOnChange?: boolean;
      /** Gives the options to show for the text, with their groups. Without it, those whose label has the text, whatever its case. */
      filter?: OptionsFilter<Value, JSX.Element>;
      /** Shown in the dropdown while it has no option. Without it, a dropdown with no option is not shown. */
      nothingFoundMessage?: JSX.Element;
      /** Leaves the chosen options out of the dropdown. */
      hidePickedOptions?: boolean;
      /** The colour of the chevron: a key of the theme's colours or any CSS colour. */
      chevronColor?: OsechiColor;
      /** Marks the chosen options with a tick. */
      withCheckIcon?: boolean;
      /** The side of the label the tick is on. */
      checkIconPosition?: "left" | "right";
      /** Keeps room for the tick on every option, so that the labels line up. */
      withAlignedLabels?: boolean;
      /** Renders the content of an option in place of its label and tick. */
      renderOption?: (rendered: RenderedOption<Value>) => JSX.Element;
      /** Called with the value of the option that is pressed or that Enter chooses, before `onChange`. */
      onOptionSubmit?: (value: Value) => void;
      /** The props of the hidden input that a form sends. */
      hiddenInputProps?: Omit<HiddenInputProps, "type" | "value">;
      /** The text between the values that a form sends. */
      hiddenInputValuesDivider?: string;
      /** The store of `createMultiSelect`, read once. The props that are also options of `createMultiSelect`, from `value` and `onChange` to `scrollBehavior`, then do nothing: give them to `createMultiSelect`. */
      store?: MultiSelectStore<Value> | null;
    },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<MultiSelectProps>(
  "MultiSelect",
  inputFamily,
)({
  ...omit(optionFieldDefaults, "autoSelectOnBlur"),
  checkIconPosition: "left",
  clearSearchOnChange: true,
  hidePickedOptions: false,
  hiddenInputValuesDivider: ",",
  rightSectionPointerEvents: "none",
  searchable: false,
  withAlignedLabels: false,
  withCheckIcon: true,
  withPillsReorder: false,
  wrapPills: true,
});

const ownKeys = [
  ...optionFieldKeys,
  ...pillsLookKeys,
  "checkIconPosition",
  "chevronColor",
  "clearSearchOnChange",
  "defaultSearchValue",
  "form",
  "hiddenInputProps",
  "hiddenInputValuesDivider",
  "hidePickedOptions",
  "maxValues",
  "name",
  "nothingFoundMessage",
  "onMaxValues",
  "onRemove",
  "onSearchChange",
  "placeholder",
  "searchValue",
  "searchable",
  "withAlignedLabels",
  "withCheckIcon",
] as const;

export function MultiSelect<Value extends ComboboxOptionValue = string>(
  rawProps: MultiSelectProps<Value>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("MultiSelect", styles, props, {
    keep: ownKeys,
    wraps: Object.keys(InputBase.classes),
    drawnByComponents: ["pillsList", "pill", "inputField"],
  });
  const store = untrack(() => props.store) ?? createMultiSelect<Value>(props);
  const data = createMemo(() => {
    const options = parsedComboboxData(props.data);
    const lookup = lookupOf(options);
    store.registerOptions(lookup);
    return { options, lookup };
  });
  const shown = createMemo(() =>
    (props.filter ?? filteredByLabel)({
      options: props.hidePickedOptions
        ? withoutPicked(data().options, ({ value }) => store.value().includes(value))
        : data().options,
      search: props.searchable ? store.search() : "",
      limit: props.limit ?? Infinity,
    }),
  );
  const most = () => props.maxValues ?? Infinity;
  const isKept = (value: Value) => data().lookup.get(value)?.disabled === true;

  const submit = (value: Value) => {
    props.onOptionSubmit?.(value);
    if (props.clearSearchOnChange) store.setSearch("");
    store.updateSelectedOptionIndex("selected");
    const { values, change } = valuesOnceSubmitted(store.getValue(), value, most());
    if (change === "refused") {
      props.onMaxValues?.();
      return;
    }
    store.setValue(values);
    if (change === "removed") props.onRemove?.(value);
  };

  const field = createOptionField({
    of: props,
    store,
    text: () => store.search(),
    takesText: () => props.searchable,
    isSearching: () => props.searchable && store.search().length > 0,
    withChevron: true,
    isInABox: true,
    hasValue: () => store.value().length > 0,
    onEdited: (event) => {
      const { value: text } = event.currentTarget;
      if (props.readOnly) return false;
      const edit = editOf(event, event.currentTarget);
      const lookup = edit === "typed" ? undefined : ifLoaded(data)?.lookup;
      const named = lookup === undefined ? undefined : optionLabelled(lookup, text);
      if (named !== undefined) {
        const { values, change } = valuesOnceSubmitted(store.getValue(), named.value, most());
        if (change === "refused") props.onMaxValues?.();
        if (change === "added") store.setValue(values);
        store.setSearch(props.clearSearchOnChange || !props.searchable ? "" : text);
        return false;
      }
      if (edit === "written" || !props.searchable) return false;
      store.resetSelectedOption();
      store.setSearch(text);
      store.openDropdown("keyboard");
      return true;
    },
    onEmptied: () => {
      store.setValue([]);
      store.setSearch("");
    },
    onLeft: () => store.setSearch(""),
    onKeyDown: (event) => {
      if (
        event.key === "Backspace" &&
        !event.defaultPrevented &&
        !event.isComposing &&
        field.canInteract()
      ) {
        const isWriting = store.getSearch().length > 0;
        if (!isWriting) pills.takeOutAt(indexToErase(store.getValue(), isKept));
      }
      pills.reorder.onFieldKeyDown(event);
    },
  });

  const pills = createPills<Value>({
    of: props,
    canInteract: field.canInteract,
    options: () => store.valueOptions(),
    getValue: store.getValue,
    setValue: (value) => store.setValue(value),
    isKept,
    onRemove: (value) => props.onRemove?.(value),
  });

  return (
    <WithOptions
      field={field}
      part={part}
      data={latest(shown)}
      look={props}
      multiple
      isChecked={(value) => store.value().includes(value)}
      isRefused={(value) => store.value().length >= most() && !store.value().includes(value)}
      onRefused={() => props.onMaxValues?.()}
      nothingFoundMessage={props.nothingFoundMessage}
      onSubmitted={submit}
      hiddenInput={
        <ComboboxHiddenInput
          name={props.name}
          form={props.form}
          disabled={props.disabled}
          valuesDivider={props.hiddenInputValuesDivider}
          {...props.hiddenInputProps}
          value={store.value()}
        />
      }
    >
      <PillsControl
        root={root}
        field={field}
        pills={pills}
        part={part}
        fieldType={!props.searchable && !props.placeholder ? "hidden" : "visible"}
        placeholder={props.placeholder}
        required={props.required}
      />
    </WithOptions>
  );
}

MultiSelect.classes = {
  ...stableClassesLike("MultiSelect", InputBase.classes),
  ...dropdownClasses("MultiSelect"),
  pillsList: stableClass("MultiSelect", "pillsList"),
  pill: stableClass("MultiSelect", "pill"),
  inputField: stableClass("MultiSelect", "inputField"),
};
MultiSelect.extend = extend<MultiSelectProps>;
MultiSelect.withProps = withProps(MultiSelect);
