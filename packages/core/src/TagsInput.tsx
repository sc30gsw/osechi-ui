import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, latest, omit, untrack } from "solid-js";
import { parsedComboboxData, type ComboboxData } from "#/src/combobox-data.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { endsAComposition } from "#/src/create-combobox-target-props.ts";
import {
  createTagsInput,
  typedTag,
  type TagsInputStore,
  type TagsInputStoreOptions,
} from "#/src/create-tags-input.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { type HiddenInputProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { editOf } from "#/src/field-edit.ts";
import { callHandler } from "#/src/call-handler.ts";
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
  itemsOf,
  assertDistinctValues,
  type OptionsFilter,
  plainText,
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

export type TagsInputProps = ElementProps<
  "input",
  typeof styles,
  OfTheOptionField &
    PillsLook<string> & {
      children?: never;
      readonly?: never;
      /** The tags to suggest: values, `{ value, label, disabled }` items, or groups of them. Each value may be there once. The user can add any other tag too. */
      data?: ComboboxData<ComboboxOptionValue, JSX.Element>;
      /** The tags. A tag the app does not take is undone. */
      value?: readonly string[];
      /** The tags it starts with when no `value` is given. */
      defaultValue?: readonly string[];
      /** Called with the new tags. */
      onChange?: TagsInputStoreOptions["onChange"];
      /** Called with a tag that the user takes out, by its pill or Backspace. */
      onRemove?: (tag: string) => void;
      /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
      searchValue?: string;
      /** The text the field starts with when no `searchValue` is given. */
      defaultSearchValue?: string;
      /** Called with the text of the field each time it changes. */
      onSearchChange?: (value: string) => void;
      /** The most tags to add. The suggestions are then disabled. */
      maxTags?: number;
      /** Called with a tag that is not added because there are `maxTags` already. */
      onMaxTags?: TagsInputStoreOptions["onMaxTags"];
      /** Adds a tag that is there already. */
      allowDuplicates?: boolean;
      /** Tells whether a tag is there already. Without it, a tag with the same letters is, whatever their case. */
      isDuplicate?: TagsInputStoreOptions["isDuplicate"];
      /** Called with a tag that is there already, also when `allowDuplicates` adds it. */
      onDuplicate?: TagsInputStoreOptions["onDuplicate"];
      /** The texts that end a tag, typed or pasted. `[","]` unless given. */
      splitChars?: readonly string[];
      /** Adds the text that is left in the field as a tag when the focus leaves it. */
      acceptValueOnBlur?: boolean;
      /** Gives the options to show for the text, with their groups. Without it, those whose label has the text, whatever its case. */
      filter?: OptionsFilter<ComboboxOptionValue, JSX.Element>;
      /** Renders the content of an option in place of its label. */
      renderOption?: (rendered: RenderedOption<ComboboxOptionValue>) => JSX.Element;
      /** Called with the value of the option that is pressed or that Enter chooses, and with a typed tag that Enter or leaving the field adds, but not one that `splitChars` ends. */
      onOptionSubmit?: (value: ComboboxOptionValue) => void;
      /** The props of the hidden input that a form sends. */
      hiddenInputProps?: Omit<HiddenInputProps, "type" | "value">;
      /** The text between the tags that a form sends. */
      hiddenInputValuesDivider?: string;
      /** The store of `createTagsInput`, read once. The props that are also options of `createTagsInput`, from `value` and `onChange` to `splitChars`, then do nothing: give them to `createTagsInput`. */
      store?: TagsInputStore | null;
    },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<TagsInputProps>(
  "TagsInput",
  inputFamily,
)({
  ...omit(optionFieldDefaults, "autoSelectOnBlur"),
  acceptValueOnBlur: true,
  allowDuplicates: false,
  hiddenInputValuesDivider: ",",
  withPillsReorder: false,
  wrapPills: true,
});

const ownKeys = [
  ...optionFieldKeys,
  ...pillsLookKeys,
  "acceptValueOnBlur",
  "allowDuplicates",
  "defaultSearchValue",
  "form",
  "hiddenInputProps",
  "hiddenInputValuesDivider",
  "isDuplicate",
  "maxTags",
  "name",
  "onDuplicate",
  "onMaxTags",
  "onRemove",
  "onSearchChange",
  "placeholder",
  "searchValue",
  "splitChars",
] as const;

export function TagsInput(rawProps: TagsInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("TagsInput", styles, props, {
    keep: ownKeys,
    wraps: Object.keys(InputBase.classes),
    drawnByComponents: ["pillsList", "pill", "inputField"],
  });
  const store = untrack(() => props.store) ?? createTagsInput(props);
  const data = createMemo(() => {
    const options = parsedComboboxData(props.data);
    assertDistinctValues(options);
    return { options, lookup: new Map(itemsOf(options).map((item) => [String(item.value), item])) };
  });
  const shown = createMemo(() => {
    const tags = new Set(store.value().map(plainText));
    return (props.filter ?? filteredByLabel)({
      options: withoutPicked(data().options, (item) =>
        [item.label, String(item.value)].some((text) => tags.has(plainText(text))),
      ),
      search: store.search(),
      limit: props.limit ?? Infinity,
    });
  });

  const split = (text: string) => {
    store.addSplittedTags(text);
    store.resetSelectedOption();
  };
  const addTheText = () => {
    const search = store.getSearch();
    if (store.endsATag(search)) return split(search);
    const tag = typedTag(search);
    store.resetSelectedOption();
    if (tag !== undefined && store.addTag(tag)) props.onOptionSubmit?.(tag);
  };

  let textBeforeComposing = "";

  const field = createOptionField({
    of: props,
    store,
    text: () => store.search(),
    takesText: () => true,
    isSearching: () => true,
    withChevron: false,
    isInABox: true,
    hasValue: () => store.value().length > 0,
    onEdited: (event) => {
      const { value: text } = event.currentTarget;
      const edit = editOf(event, event.currentTarget);
      if (props.readOnly || edit === "written") return false;
      const before = store.getSearch();
      const isCorrected = before.length > 0 && event.inputType === "insertReplacementText";
      const isFilled = edit === "filled" && !isCorrected;
      if (isFilled || (!event.isComposing && store.endsATag(text, before))) {
        split(text);
        event.currentTarget.value = store.getSearch();
        return true;
      }
      store.setSearch(text);
      store.resetSelectedOption();
      return true;
    },
    onEmptied: () => {
      store.setValue([]);
      store.setSearch("");
    },
    onLeft: () => {
      if (props.acceptValueOnBlur && field.canInteract()) addTheText();
    },
    onKeyDown: (event) => {
      if (event.defaultPrevented || !field.canInteract()) return;
      const hasText = store.getSearch().length > 0;
      if (event.isComposing || endsAComposition(event)) return;
      if (event.key === "Backspace" && !hasText) pills.takeOutAt(store.getValue().length - 1);
      const marked = store.getSelectedOptionId();
      const isChoosing = store.isDropdownOpened() && marked !== null;
      if (event.key === "Enter" && !isChoosing && typedTag(store.getSearch()) !== undefined) {
        event.preventDefault();
        addTheText();
        return;
      }
      pills.reorder.onFieldKeyDown(event);
    },
  });

  const pills = createPills<string>({
    of: props,
    canInteract: field.canInteract,
    options: () =>
      store.value().map((tag) => ({ label: tag, ...data().lookup.get(tag), value: tag })),
    textOf: ({ value }) => value,
    getValue: store.getValue,
    setValue: (tags) => store.setValue(tags),
    onRemove: (tag) => props.onRemove?.(tag),
  });

  return (
    <WithOptions
      field={field}
      part={part}
      data={latest(shown)}
      look={{ renderOption: props.renderOption }}
      isRefused={() => store.maxTagsReached()}
      onRefused={(value) => store.addTag(String(value))}
      onSubmitted={(value) => {
        props.onOptionSubmit?.(value);
        store.setSearch("");
        store.addTag(String(value));
        store.resetSelectedOption();
      }}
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
        events={{
          onCompositionStart: (event: CompositionEvent & { currentTarget: HTMLInputElement }) => {
            callHandler(props.onCompositionStart, event);
            textBeforeComposing = store.getSearch();
          },
          onCompositionEnd: (event: CompositionEvent & { currentTarget: HTMLInputElement }) => {
            callHandler(props.onCompositionEnd, event);
            const { value: text } = event.currentTarget;
            if (field.canInteract() && store.endsATag(text, textBeforeComposing)) split(text);
          },
          onPaste: (event: ClipboardEvent & { currentTarget: HTMLInputElement }) => {
            callHandler(props.onPaste, event);
            const pasted = event.clipboardData?.getData("text/plain") ?? "";
            const isTaken = pasted.length > 0 && field.canInteract();
            if (event.defaultPrevented || !isTaken) return;
            event.preventDefault();
            const { value: text, selectionStart, selectionEnd } = event.currentTarget;
            split(
              text.slice(0, selectionStart ?? text.length) +
                pasted +
                text.slice(selectionEnd ?? text.length),
            );
          },
        }}
        placeholder={props.placeholder}
        required={props.required}
      />
    </WithOptions>
  );
}

TagsInput.classes = {
  ...stableClassesLike("TagsInput", InputBase.classes),
  ...dropdownClasses("TagsInput"),
  pillsList: stableClass("TagsInput", "pillsList"),
  pill: stableClass("TagsInput", "pill"),
  inputField: stableClass("TagsInput", "inputField"),
};
TagsInput.extend = extend<TagsInputProps>;
TagsInput.withProps = withProps(TagsInput);
