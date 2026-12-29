import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, createUniqueId, latest, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { parsedComboboxData, type ComboboxData } from "#/src/combobox-data.ts";
import {
  ComboboxHiddenInput,
  type ComboboxHiddenInputProps,
} from "#/src/combobox-hidden-input.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import type { ComboboxDropdownEventSource } from "#/src/combobox-store.ts";
import { ComboboxTarget } from "#/src/combobox-targets.tsx";
import { Combobox, type ComboboxProps } from "#/src/combobox.tsx";
import { ComboboxChevron } from "#/src/ComboboxChevron.tsx";
import { ComboboxClearButton, type ComboboxClearButtonProps } from "#/src/ComboboxClearButton.tsx";
import { createSelect, type SelectStore, type SelectStoreOptions } from "#/src/create-select.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { editOf } from "#/src/field-edit.ts";
import {
  clearButtonTarget,
  type ClearSectionMode,
  FieldRightSection,
} from "#/src/field-right-section.tsx";
import { InputBase } from "#/src/InputBase.tsx";
import { inputFamily, type InputBaseOwnProps } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import { OptionsDropdown, type RenderedOption } from "#/src/options-dropdown.tsx";
import {
  filteredByLabel,
  lookupOf,
  optionLabelled,
  type OptionsFilter,
} from "#/src/options-filter.ts";
import { compiledClass } from "#/src/part-sources.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { given, rendersSomething } from "#/src/renders-something.ts";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";
import { answerToEdit, valueOnceSubmitted } from "#/src/select-states.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";

const styles = stylex.create({
  root: {},
  dropdown: {},
  options: {},
  option: {},
  empty: {},
  group: {},
  groupLabel: {},
});

const chevronStyles = stylex.create({
  turns: {
    transform: { default: null, "[data-opened]": "rotate(180deg)" },
    transitionDuration: "150ms",
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
  },
});

type SelectOwnProps<Value extends ComboboxOptionValue> = Omit<InputBaseOwnProps, "pointer"> & {
  /** The options: values, `{ value, label, disabled }` items, or groups of them. Each value may be there once. */
  data?: ComboboxData<Value, JSX.Element>;
  /** The value of the chosen option, `null` for none. A choice the app does not take is undone. */
  value?: Value | null;
  /** The value it starts with when no `value` is given, `null` for none. */
  defaultValue?: Value | null;
  /** Called with the new value and its option, both `null` when nothing is chosen any more. */
  onChange?: SelectStoreOptions<Value>["onChange"];
  /** Called when the clear button is pressed. */
  onClear?: () => void;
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
  /** The most options to show at a time. */
  limit?: number;
  /** Shown in the dropdown while it has no option. Without it, a dropdown with no option is not shown. */
  nothingFoundMessage?: JSX.Element;
  /** Pressing the chosen option again leaves nothing chosen. */
  allowDeselect?: boolean;
  /** Shows a button that empties the field, while there is a value. */
  clearable?: boolean;
  /** What the right section shows while the clear button does: both, only the `rightSection` or the chevron, or only the button. */
  clearSectionMode?: ClearSectionMode;
  /** The props of the clear button. */
  clearButtonProps?: Omit<ComboboxClearButtonProps, "onClear">;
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
  /** Whether the dropdown is open. While it is given, the app keeps it. */
  dropdownOpened?: boolean;
  /** Whether the dropdown starts open while `dropdownOpened` is not given. */
  defaultDropdownOpened?: boolean;
  /** Called when the dropdown opens, or is to open while `dropdownOpened` is given, with what asked. */
  onDropdownOpen?: (eventSource: ComboboxDropdownEventSource) => void;
  /** Called when the dropdown closes, or is to close while `dropdownOpened` is given, with what asked. */
  onDropdownClose?: (eventSource: ComboboxDropdownEventSource) => void;
  /** Opens the dropdown when a `searchable` field takes the focus. */
  openOnFocus?: boolean;
  /** Chooses the option the keys have selected when the focus leaves the field. */
  autoSelectOnBlur?: boolean;
  /** Selects the first option each time the text changes, so that Enter chooses it. */
  selectFirstOptionOnChange?: boolean;
  /** Selects the first option when the dropdown opens, so that Enter chooses it. */
  selectFirstOptionOnDropdownOpen?: boolean;
  /** Puts the options in a `ScrollArea`, no higher than `maxDropdownHeight`. */
  withScrollArea?: boolean;
  /** The greatest height of the options, a number of pixels or any CSS length. */
  maxDropdownHeight?: string | number;
  /** The props of the `ScrollArea` around the options. */
  scrollAreaProps?: Omit<ScrollAreaAutosizeProps, "children">;
  /** `viewport` lets the dropdown take the room it has on its side of the field, in place of `maxDropdownHeight`. */
  floatingHeight?: ComboboxProps["floatingHeight"];
  /** How an option that the keys select is scrolled into view, `instant` unless given. */
  scrollBehavior?: ScrollBehavior;
  /** The user can read the value and not change it. */
  readOnly?: boolean;
  /** The props of the `Combobox` around the field and its dropdown. */
  comboboxProps?: Omit<ComboboxProps, "children" | "store">;
  /** The props of the hidden input that a form sends. */
  hiddenInputProps?: Omit<ComboboxHiddenInputProps, "value">;
  /** The store of `createSelect`. It keeps the value, the text and the dropdown, in place of the props that give them or hear of them. It is read once. */
  store?: SelectStore<Value>;
};

export type SelectPart = InputWrapperPart | InputFieldPart;

export type SelectProps<Value extends ComboboxOptionValue = string> = ElementProps<
  "input",
  typeof styles,
  SelectOwnProps<Value> & { children?: never; readonly?: never },
  SelectPart
>;

const defaults = defaultsOf<SelectProps>(
  "Select",
  inputFamily,
)({
  allowDeselect: true,
  autoSelectOnBlur: false,
  checkIconPosition: "left",
  clearSectionMode: "both",
  clearable: false,
  maxDropdownHeight: 220,
  openOnFocus: true,
  readOnly: false,
  rightSectionPointerEvents: "none",
  searchable: false,
  selectFirstOptionOnChange: false,
  selectFirstOptionOnDropdownOpen: false,
  size: "sm",
  withAlignedLabels: false,
  withCheckIcon: true,
  withScrollArea: true,
});

const ownKeys = [
  "allowDeselect",
  "autoSelectOnBlur",
  "autocomplete",
  "checkIconPosition",
  "chevronColor",
  "children",
  "clearButtonProps",
  "clearSectionMode",
  "clearable",
  "comboboxProps",
  "data",
  "defaultDropdownOpened",
  "defaultSearchValue",
  "defaultValue",
  "dropdownOpened",
  "filter",
  "floatingHeight",
  "form",
  "hiddenInputProps",
  "limit",
  "maxDropdownHeight",
  "name",
  "nothingFoundMessage",
  "onChange",
  "onClear",
  "onDropdownClose",
  "onDropdownOpen",
  "onOptionSubmit",
  "onSearchChange",
  "openOnFocus",
  "readOnly",
  "readonly",
  "renderOption",
  "scrollAreaProps",
  "scrollBehavior",
  "searchValue",
  "searchable",
  "selectFirstOptionOnChange",
  "selectFirstOptionOnDropdownOpen",
  "store",
  "value",
  "withAlignedLabels",
  "withCheckIcon",
  "withScrollArea",
] as const;

type DropdownPart = Exclude<keyof typeof styles, "root">;

const dropdownParts = ["dropdown", "options", "option", "empty", "group", "groupLabel"] as const;

const ownStyle = (style: unknown) =>
  typeof style === "object" && style !== null ? (style as JSX.CSSProperties) : {};

const isChosen = (value: unknown) => value !== null;

const opensQuickly = { duration: 150 } as const;

const roomForTheClearButton: Readonly<Record<string, string>> = {
  xs: "0.75rem",
  sm: "1rem",
  md: "1.375rem",
  lg: "1.75rem",
  xl: "2.375rem",
};

export function Select<Value extends ComboboxOptionValue = string>(
  props: SelectProps<Value>,
): JSX.Element;
export function Select(props: SelectProps): JSX.Element;
export function Select(rawProps: SelectProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("Select", styles, props, {
    keep: ownKeys,
    wraps: Object.keys(InputBase.classes),
  });
  const ownStore = createSelect({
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
    onDropdownOpen: (eventSource) => props.onDropdownOpen?.(eventSource),
    onDropdownClose: (eventSource) => props.onDropdownClose?.(eventSource),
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

  createEffect(store.dropdownOpened, (opened) => {
    if (!opened) {
      const resetting = setTimeout(() => store.resetSelectedOption());
      return () => clearTimeout(resetting);
    }
    if (!untrack(() => props.selectFirstOptionOnDropdownOpen)) {
      store.updateSelectedOptionIndex("active", { scrollIntoView: true, skipIfPending: true });
      return undefined;
    }
    const selecting = setTimeout(() => {
      const selected = store.getSelectedOptionId();
      if (selected === null) store.selectFirstOption();
    });
    return () => clearTimeout(selecting);
  });
  createEffect(
    () => store.search(),
    () => {
      if (untrack(() => props.selectFirstOptionOnChange) && store.isDropdownOpened()) {
        store.selectFirstOption();
      }
    },
    { defer: true },
  );

  const canInteract = () => !props.readOnly && !props.disabled;
  const submit = (value: string) => {
    props.onOptionSubmit?.(value);
    const next = valueOnceSubmitted(store.getValue(), value, props.allowDeselect);
    if (next !== store.getValue()) store.setValue(next);
    store.resetSearch();
    store.closeDropdown();
  };
  const hearEdit = (event: InputEvent & { readonly currentTarget: HTMLInputElement }) => {
    const { value: text } = event.currentTarget;
    const named = optionLabelled(lookupNow() ?? new Map<string, never>(), text);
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

  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const label = children(() => props.label);
  const labelId = () => {
    const isPlaced = props.inputWrapperOrder?.includes("label") ?? true;
    if (!isPlaced || !rendersSomething(label())) return undefined;
    return textId(props.labelProps?.id) ?? `${textId(props.wrapperProps?.id) ?? id()}-label`;
  };
  const error = children(() => props.error);
  const clears = () => props.clearable && isChosen(store.value()) && canInteract();
  const rightSectionWidth = () => {
    if (props.rightSectionWidth !== undefined) return props.rightSectionWidth;
    if (!clears() || props.clearSectionMode !== "both") return undefined;
    return `calc(var(--input-height) + ${roomForTheClearButton[String(props.size)] ?? "1rem"})`;
  };
  const inTheDropdown = <Look,>(lookOf: (name: DropdownPart) => Look) =>
    Object.fromEntries(dropdownParts.map((name) => [name, lookOf(name)]));

  return (
    <>
      <Combobox
        size={props.size ?? undefined}
        classes={inTheDropdown((name) => part(name).class)}
        styles={inTheDropdown((name) => ownStyle(part(name).style))}
        attributes={props.attributes}
        unstyled={props.unstyled}
        floatingHeight={props.floatingHeight}
        transitionProps={props.searchable ? { ...opensQuickly, exitDuration: 0 } : opensQuickly}
        {...props.comboboxProps}
        store={store}
        readOnly={props.readOnly}
        onOptionSubmit={(value, option) => {
          submit(value as string);
          props.comboboxProps?.onOptionSubmit?.(value, option);
        }}
      >
        <ComboboxTarget
          targetType={props.searchable ? "input" : "button"}
          autocomplete={typeof props.autocomplete === "string" ? props.autocomplete : undefined}
        >
          <InputBase
            {...root}
            id={id()}
            label={label()}
            error={error()}
            size={props.size}
            variant={props.variant}
            pointer={!props.searchable}
            readonly={props.readOnly || !props.searchable}
            defaultValue={store.search()}
            value={store.search()}
            rightSectionWidth={rightSectionWidth()}
            rightSection={
              <FieldRightSection
                given={props.rightSection}
                clearable={clears()}
                mode={props.clearSectionMode}
                chevron={
                  <ComboboxChevron
                    size={props.size ?? undefined}
                    error={given(error())}
                    color={props.chevronColor}
                    unstyled={props.unstyled}
                    mod={{ opened: store.dropdownOpened() }}
                    class={props.unstyled ? undefined : compiledClass(chevronStyles.turns)}
                  />
                }
                clearButton={
                  <ComboboxClearButton
                    {...props.clearButtonProps}
                    class={[
                      props.unstyled ? undefined : clearButtonTarget,
                      props.clearButtonProps?.class,
                    ]}
                    onClear={() => {
                      store.setValue(null);
                      store.resetSearch();
                      props.onClear?.();
                    }}
                  />
                }
              />
            }
            onInput={(event: InputEvent & { readonly currentTarget: HTMLInputElement }) => {
              hearEdit(event);
              callHandler(props.onInput, event);
            }}
            onFocus={(event: FocusEvent) => {
              if (props.openOnFocus && props.searchable && canInteract()) store.openDropdown();
              callHandler(props.onFocus, event);
            }}
            onBlur={(event: FocusEvent) => {
              if (props.autoSelectOnBlur) store.clickSelectedOption();
              store.closeDropdown();
              store.resetSearch();
              callHandler(props.onBlur, event);
            }}
            onClick={(event: MouseEvent) => {
              if (canInteract()) {
                if (props.searchable) store.openDropdown("mouse");
                else store.toggleDropdown("mouse");
              }
              callHandler(props.onClick, event);
            }}
          />
        </ComboboxTarget>
        <OptionsDropdown
          data={latest(shown)}
          look={props}
          isChecked={(value) => value === store.value()}
          hidden={!canInteract()}
          nothingFoundMessage={props.nothingFoundMessage}
          labelledBy={labelId()}
          label={textId(props["aria-label"])}
          unstyled={props.unstyled}
          withScrollArea={props.withScrollArea}
          maxDropdownHeight={props.maxDropdownHeight}
          scrollAreaProps={props.scrollAreaProps}
        />
      </Combobox>
      <ComboboxHiddenInput
        name={props.name}
        form={props.form}
        disabled={props.disabled}
        {...props.hiddenInputProps}
        value={store.value()}
      />
    </>
  );
}

Select.classes = {
  ...stableClassesLike("Select", InputBase.classes),
  dropdown: stableClass("Select", "dropdown"),
  options: stableClass("Select", "options"),
  option: stableClass("Select", "option"),
  empty: stableClass("Select", "empty"),
  group: stableClass("Select", "group"),
  groupLabel: stableClass("Select", "groupLabel"),
};
Select.extend = extend<SelectProps>;
const generic: <Value extends ComboboxOptionValue = string>(
  props: SelectProps<Value>,
) => JSX.Element = Select;
Select.withProps = withProps(generic);
