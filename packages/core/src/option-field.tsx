import * as stylex from "@stylexjs/stylex";
import { isServer, type JSX } from "@solidjs/web";
import {
  children,
  createEffect,
  createSignal,
  createUniqueId,
  latest,
  Show,
  untrack,
} from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { ParsedComboboxData } from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { noOption } from "#/src/combobox-states.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import { ComboboxTarget } from "#/src/combobox-targets.tsx";
import { Combobox, type ComboboxProps } from "#/src/combobox.tsx";
import { ComboboxChevron } from "#/src/ComboboxChevron.tsx";
import { ComboboxClearButton, type ComboboxClearButtonProps } from "#/src/ComboboxClearButton.tsx";
import type { OsechiColor } from "#/src/colors.ts";
import type { DropdownStoreOptions } from "#/src/dropdown-store.ts";
import {
  clearButtonTarget,
  type ClearSectionMode,
  FieldRightSection,
} from "#/src/field-right-section.tsx";
import type { InputBaseProps } from "#/src/InputBase.tsx";
import { madeInInput } from "#/src/input-context.ts";
import type { InputBaseOwnProps } from "#/src/input-field-props.ts";
import { type OptionLook, OptionsDropdown } from "#/src/options-dropdown.tsx";
import { compiledClass } from "#/src/part-sources.ts";
import { given, rendersSomething } from "#/src/renders-something.ts";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";
import { scaled } from "#/src/scale.ts";
import { stableClass } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";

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

export type OptionFieldOwnProps = Omit<InputBaseOwnProps, "pointer"> &
  Omit<DropdownStoreOptions, "dropdownOpened" | "scrollBehavior"> & {
    /** The most options to show at a time. A `filter` of your own is given it and has to keep to it. */
    limit?: number;
    /** Called when the clear button is pressed. */
    onClear?: () => void;
    /** Shows a button that empties the field, while there is a value that the user can change. */
    clearable?: boolean;
    /** What the right section holds while `clearable` has something to clear: `both`, `rightSection` for the `rightSection` or the chevron alone, `clear` for the clear button alone. */
    clearSectionMode?: ClearSectionMode;
    /** Given to the clear button that `clearable` shows. For its press, use `onClear`. */
    clearButtonProps?: Omit<ComboboxClearButtonProps, "onClear">;
    /** Whether the dropdown is open. While it is given, the app keeps it. */
    dropdownOpened?: boolean;
    /** Chooses the option the keys have selected when the focus leaves the field. It never takes a choice back. */
    autoSelectOnBlur?: boolean;
    /** Opens the dropdown when a field that takes text takes the focus. */
    openOnFocus?: boolean;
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
    /** How a selected option is scrolled into view, the chosen one as the dropdown opens included. `instant` unless given. */
    scrollBehavior?: ScrollBehavior;
    /** The user can read the value and not change it. */
    readOnly?: boolean;
    /** The props of the `Combobox` around the field and its dropdown. */
    comboboxProps?: Omit<ComboboxProps, "children" | "store">;
  };

export const optionFieldDefaults = {
  autoSelectOnBlur: false,
  clearSectionMode: "both",
  clearable: false,
  maxDropdownHeight: 220,
  openOnFocus: true,
  readOnly: false,
  selectFirstOptionOnChange: false,
  selectFirstOptionOnDropdownOpen: false,
  size: "sm",
  withScrollArea: true,
} as const;

export const optionFieldKeys = [
  "autoSelectOnBlur",
  "autocomplete",
  "children",
  "clearButtonProps",
  "clearSectionMode",
  "clearable",
  "comboboxProps",
  "data",
  "defaultDropdownOpened",
  "defaultValue",
  "dropdownOpened",
  "filter",
  "floatingHeight",
  "limit",
  "maxDropdownHeight",
  "onChange",
  "onClear",
  "onDropdownClose",
  "onDropdownOpen",
  "onOptionSubmit",
  "openOnFocus",
  "readOnly",
  "readonly",
  "renderOption",
  "scrollAreaProps",
  "scrollBehavior",
  "selectFirstOptionOnChange",
  "selectFirstOptionOnDropdownOpen",
  "store",
  "value",
  "withScrollArea",
] as const;

const dropdownParts = ["dropdown", "options", "option", "empty", "group", "groupLabel"] as const;

type DropdownPart = (typeof dropdownParts)[number];

type DropdownParts<Name extends string = DropdownPart> = { readonly [Part in Name]: string };

export function dropdownClasses(component: string): DropdownParts {
  return Object.fromEntries(
    dropdownParts.map((part) => [part, stableClass(component, part)]),
  ) as DropdownParts;
}

export const ownStyle = (style: unknown) =>
  typeof style === "object" && style !== null ? (style as JSX.CSSProperties) : {};

const opensQuickly = { duration: 150 } as const;

const roomForTheClearButton: Readonly<Record<string, string>> = {
  xs: "0.75rem",
  sm: "1rem",
  md: "1.375rem",
  lg: "1.75rem",
  xl: "2.375rem",
};

type Edited = InputEvent & { readonly currentTarget: HTMLInputElement };

type FieldGiven = Omit<OptionFieldOwnProps, "maxDropdownHeight" | "withScrollArea"> &
  Required<Pick<OptionFieldOwnProps, "maxDropdownHeight" | "withScrollArea">> & {
    readonly chevronColor?: OsechiColor;
    readonly attributes?: ComboboxProps["attributes"];
    readonly autocomplete?: unknown;
    readonly disabled?: boolean;
    readonly unstyled?: boolean;
    readonly id?: unknown;
    readonly "aria-label"?: unknown;
    readonly onInput?: unknown;
    readonly onFocus?: unknown;
    readonly onBlur?: unknown;
    readonly onClick?: unknown;
  };

type OptionFieldSetup = {
  readonly of: FieldGiven;
  readonly store: ComboboxStore;
  readonly text: () => string;
  readonly takesText: () => boolean;
  readonly isSearching: () => boolean;
  readonly withChevron: boolean;
  readonly hasValue: () => boolean;
  readonly onEdited: (event: Edited) => boolean;
  readonly onEmptied: () => void;
  readonly onLeft?: () => void;
};

type OptionField = {
  readonly setup: OptionFieldSetup;
  readonly canInteract: () => boolean;
  readonly isLeaving: () => boolean;
  readonly labelId: () => string | undefined;
  readonly input: Partial<InputBaseProps>;
};

export function createOptionField(setup: OptionFieldSetup): OptionField {
  const { of, store } = setup;
  createEffect(store.dropdownOpened, (opened) => {
    if (!opened) {
      const resetting = setTimeout(() => store.resetSelectedOption());
      return () => clearTimeout(resetting);
    }
    if (!untrack(() => of.selectFirstOptionOnDropdownOpen)) {
      if (untrack(setup.isSearching)) return undefined;
      store.updateSelectedOptionIndex("active", { scrollIntoView: true, skipIfPending: true });
      return undefined;
    }
    const selecting = setTimeout(() => {
      const selected = store.getSelectedOptionId();
      if (selected === null) store.selectFirstOption();
    });
    return () => clearTimeout(selecting);
  });
  const [edits, setEdits] = createSignal(0);
  createEffect(
    () => [setup.text(), latest(edits)],
    () => {
      if (!untrack(() => of.selectFirstOptionOnChange) || !store.isDropdownOpened()) return;
      if (untrack(setup.isSearching)) store.selectFirstOption();
    },
    { defer: true },
  );

  const canInteract = () => !of.readOnly && !of.disabled;
  const generatedId = createUniqueId();
  const id = () => textId(of.id) ?? generatedId;
  const label = children(() => of.label);
  const labelId = () => {
    const isPlaced = of.inputWrapperOrder?.includes("label") ?? true;
    if (!isPlaced || !rendersSomething(label())) return undefined;
    return textId(of.labelProps?.id) ?? `${textId(of.wrapperProps?.id) ?? id()}-label`;
  };
  const error = children(() => of.error);
  const ownSection = madeInInput({ size: () => of.size }, () => children(() => of.rightSection));
  const clears = () => of.clearable === true && setup.hasValue() && canInteract();
  const rightSectionWidth = () => {
    if (of.rightSectionWidth !== undefined) return of.rightSectionWidth;
    const isBesideAnother = setup.withChevron || rendersSomething(ownSection());
    if (!clears() || !isBesideAnother || of.clearSectionMode !== "both") return undefined;
    return scaled(
      `calc(var(--input-height) + ${roomForTheClearButton[String(of.size)] ?? "1rem"})`,
    );
  };
  let isLeaving = false;
  const input: Partial<InputBaseProps> = {
    get id() {
      return id();
    },
    get label() {
      return label();
    },
    get error() {
      return error();
    },
    get size() {
      return of.size;
    },
    get variant() {
      return of.variant;
    },
    get pointer() {
      return !setup.takesText();
    },
    get readonly() {
      return of.readOnly || !setup.takesText();
    },
    get defaultValue() {
      return setup.text();
    },
    get value() {
      return setup.text();
    },
    get rightSectionWidth() {
      return rightSectionWidth();
    },
    get rightSection() {
      return (
        <FieldRightSection
          given={ownSection()}
          clearable={clears()}
          mode={of.clearSectionMode}
          unstyled={of.unstyled}
          chevron={
            setup.withChevron ? (
              <ComboboxChevron
                size={of.size ?? undefined}
                error={given(error())}
                color={of.chevronColor}
                unstyled={of.unstyled}
                mod={{ opened: store.dropdownOpened() }}
                class={of.unstyled ? undefined : compiledClass(chevronStyles.turns)}
              />
            ) : undefined
          }
          clearButton={
            <ComboboxClearButton
              {...of.clearButtonProps}
              class={[of.unstyled ? undefined : clearButtonTarget, of.clearButtonProps?.class]}
              onClear={() => {
                setup.onEmptied();
                of.onClear?.();
              }}
            />
          }
        />
      );
    },
    onInput: (event: Edited) => {
      if (setup.onEdited(event)) setEdits((count) => count + 1);
      callHandler(of.onInput, event);
    },
    onFocus: (event: FocusEvent) => {
      if (of.openOnFocus && setup.takesText() && canInteract()) store.openDropdown();
      callHandler(of.onFocus, event);
    },
    onBlur: (event: FocusEvent) => {
      const selected = store.getSelectedOptionId();
      if (of.autoSelectOnBlur && selected !== null) {
        isLeaving = true;
        store.clickSelectedOption();
        isLeaving = false;
      }
      store.closeDropdown();
      setup.onLeft?.();
      callHandler(of.onBlur, event);
    },
    onClick: (event: MouseEvent) => {
      if (canInteract()) {
        if (setup.takesText()) store.openDropdown("mouse");
        else store.toggleDropdown("mouse");
      }
      callHandler(of.onClick, event);
    },
  };
  return { setup, canInteract, isLeaving: () => isLeaving, labelId, input };
}

type WithOptionsProps<Value extends ComboboxOptionValue> = {
  readonly field: OptionField;
  readonly part: (name: DropdownPart) => {
    readonly class?: JSX.ClassValue;
    readonly style?: unknown;
  };
  readonly data: ParsedComboboxData<Value, JSX.Element>;
  readonly look: OptionLook<Value>;
  readonly isChecked?: (value: Value) => boolean;
  readonly nothingFoundMessage?: JSX.Element;
  readonly onSubmitted: (value: Value, isLeaving: boolean) => void;
  readonly hiddenInput?: JSX.Element;
  readonly children: JSX.Element;
};

export function WithOptions<Value extends ComboboxOptionValue>(
  props: WithOptionsProps<Value>,
): JSX.Element {
  const { setup, canInteract, isLeaving, labelId } = untrack(() => props.field);
  const { of, store } = setup;
  createEffect(
    () => props.data,
    () => {
      if (!store.isDropdownOpened() || store.getSelectedOptionIndex() === noOption) return;
      const marked = store.getSelectedOptionId();
      if (marked !== null) store.updateSelectedOptionIndex("selected");
      else if (untrack(setup.isSearching)) store.resetSelectedOption();
      else store.updateSelectedOptionIndex("active", { skipIfPending: true });
    },
    { defer: true },
  );
  const inTheDropdown = <Look,>(lookOf: (name: DropdownPart) => Look) =>
    Object.fromEntries(dropdownParts.map((name) => [name, lookOf(name)]));
  return (
    <Show when={!isServer || props.data}>
      <Combobox
        size={of.size ?? undefined}
        classes={inTheDropdown((name) => props.part(name).class)}
        styles={inTheDropdown((name) => ownStyle(props.part(name).style))}
        attributes={of.attributes}
        unstyled={of.unstyled}
        floatingHeight={of.floatingHeight}
        transitionProps={setup.takesText() ? { ...opensQuickly, exitDuration: 0 } : opensQuickly}
        {...of.comboboxProps}
        store={store}
        readOnly={of.readOnly}
        onOptionSubmit={(value, option) => {
          props.onSubmitted(value as Value, isLeaving());
          of.comboboxProps?.onOptionSubmit?.(value, option);
        }}
      >
        <ComboboxTarget
          targetType={setup.takesText() ? "input" : "button"}
          autocomplete={typeof of.autocomplete === "string" ? of.autocomplete : undefined}
        >
          {props.children}
        </ComboboxTarget>
        <Show when={props.data}>
          <OptionsDropdown
            data={props.data}
            look={props.look}
            isChecked={props.isChecked}
            hidden={!canInteract()}
            nothingFoundMessage={props.nothingFoundMessage}
            labelledBy={labelId()}
            label={textId(of["aria-label"])}
            unstyled={of.unstyled}
            withScrollArea={of.withScrollArea}
            maxDropdownHeight={of.maxDropdownHeight}
            scrollAreaProps={of.scrollAreaProps}
          />
        </Show>
      </Combobox>
      {props.hiddenInput}
    </Show>
  );
}
