import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, createUniqueId, latest, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { type ComboboxData, type ComboboxItem, parsedComboboxData } from "#/src/combobox-data.ts";
import { agentField } from "#/src/agent-fields.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { comboboxLength, type ComboboxSize } from "#/src/combobox-sizes.ts";
import { createHeld, createSearchText } from "#/src/create-held.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { createGroupTexts, groupDefaults } from "#/src/group-field.tsx";
import { createBehaviour, createListboxController, listbox } from "#/src/headless.ts";
import { Input } from "#/src/Input.tsx";
import {
  type HiddenInputProps,
  type InputDivProps,
  inputWrapperKeys,
  type InputWrapperOwnProps,
  ownWrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import {
  InputWrapperContext,
  type InputWrapperPart,
  useInputWrapper,
} from "#/src/input-wrapper-context.ts";
import { joinedLook } from "#/src/joined-look.ts";
import { labelledFieldLook } from "#/src/labelled-field-look.ts";
import { listboxKeys } from "#/src/listbox-keys.ts";
import { ListboxOptions } from "#/src/listbox-options.tsx";
import { isOverTheMost, valuesOnceAsked } from "#/src/listbox-states.ts";
import { listboxVariables } from "#/src/Listbox.variables.ts";
import type { RenderedOption } from "#/src/options-dropdown.tsx";
import { filteredByLabel, itemsOf, lookupOf, type OptionsFilter } from "#/src/options-filter.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { landUserPress } from "#/src/shown-value.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const mouse = "@media (hover: hover)";
const enabled = ":not([data-disabled])";

const own = stylex.create({
  root: {
    "--listbox-option-fz": tokens["--osechi-font-size-sm"],
    "--listbox-option-padding": "0.375rem 0.625rem",
  },
  search: { marginBottom: "0.25rem" },
  options: {
    boxSizing: "border-box",
    display: "grid",
    fontFamily: tokens["--osechi-font-family"],
    gridTemplateColumns: "minmax(0, 1fr)",
    maxHeight: "var(--listbox-max-height, none)",
    overflowY: "auto",
    overscrollBehavior: "contain",
    rowGap: "0.25rem",
    scrollbarWidth: "thin",
  },
  option: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [`${enabled}:hover`]: { default: null, [mouse]: tokens["--osechi-color-default"] },
      [`${enabled}:active`]: tokens["--osechi-color-default"],
    },
    borderRadius: tokens["--osechi-radius-2xl"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: tokens["--osechi-cursor-type"],
      "[data-disabled]": "not-allowed",
    },
    display: "flex",
    fontSize: "var(--listbox-option-fz)",
    gap: "0.75rem",
    lineHeight: 1.43,
    minHeight: {
      default: "calc(var(--listbox-option-fz) * 18 / 7)",
      "@media (pointer: coarse)": "2.5rem",
    },
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflowWrap: "break-word",
    padding: "var(--listbox-option-padding)",
    transform: {
      default: null,
      [`${enabled}:active`]: shrinks.to98,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: "250ms",
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
  },
  empty: {
    color: tokens["--osechi-color-muted"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--listbox-option-fz)",
    padding: "var(--listbox-option-padding)",
    textAlign: "center",
  },
  group: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    rowGap: "0.25rem",
  },
  groupLabel: {
    color: tokens["--osechi-color-muted"],
    fontSize: "calc(var(--listbox-option-fz) * 6 / 7)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    padding: "var(--listbox-option-padding)",
  },
});

const styles = withSharedLook(labelledFieldLook, own);

type ListboxValue<Value, Multiple extends boolean> = Multiple extends true
  ? readonly Value[]
  : Value | null;

export type ListboxProps<
  Value extends ComboboxOptionValue = ComboboxOptionValue,
  Multiple extends boolean = boolean,
> = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    children?: never;
    /** The options: values, `{ value, label, disabled }` items, or groups of them. Each value may be there once. */
    data?: ComboboxData<Value, JSX.Element>;
    /** Lets any number of options be chosen. Then `value` and `defaultValue` are lists, and `onChange` is called with one. */
    multiple?: Multiple;
    /** The value of the chosen option, `null` for none, or with `multiple` the list of them. While it is given, the app keeps it and `onChange` asks for each change. */
    value?: ListboxValue<Value, Multiple>;
    /** What is chosen at the start when no `value` is given. A reset of the form does not bring it back. */
    defaultValue?: ListboxValue<Value, Multiple>;
    /** Called with the value a press or a key asks for, and with `multiple` with all of them, the new ones at the end. */
    onChange?: (value: Multiple extends true ? Value[] : Value | null) => void;
    /** Without `multiple`, choosing the chosen option again leaves nothing chosen. */
    allowDeselect?: boolean;
    /** The most options to choose with `multiple`. The options that are left are then disabled. */
    maxValues?: number;
    /** Puts a search field above the options. ArrowDown or Enter in it goes to the options. */
    searchable?: boolean;
    /** The text in the search field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
    searchValue?: string;
    /** The text the search field starts with when no `searchValue` is given. */
    defaultSearchValue?: string;
    /** Called with the text of the search field each time it changes. */
    onSearchChange?: (value: string) => void;
    /** The placeholder and the name of the search field. */
    searchPlaceholder?: string;
    /** Gives the options to show for the text, with their groups. Without it, those whose label has the text, whatever its case. A chosen option that is not shown stays chosen. */
    filter?: OptionsFilter<Value, JSX.Element>;
    /** Shown while there is no option. */
    nothingFoundMessage?: JSX.Element;
    /** Marks the chosen options with a tick. */
    withCheckIcon?: boolean;
    /** The side of the label the tick is on. */
    checkIconPosition?: "left" | "right";
    /** Keeps room for the tick on every option, so that the labels line up and none moves as its option is chosen. */
    withAlignedLabels?: boolean;
    /** Renders the content of an option in place of its label and tick. */
    renderOption?: (rendered: RenderedOption<Value>) => JSX.Element;
    /** The greatest height of the options, a number of pixels or any CSS length. Those that do not fit are scrolled to. */
    maxHeight?: VariableProp<typeof listboxVariables, "listbox-max-height">;
    /** The size of the label, the messages, the search field and the options. */
    size?: ComboboxSize;
    /** No option can be chosen or take the focus, and a form does not send the value. */
    disabled?: boolean;
    /** The user can read the value and not change it. */
    readOnly?: boolean;
    /** The name of the hidden input that a form sends the value in. */
    name?: string;
    /** The `id` of the form that sends the value, when the list is outside it. */
    form?: string;
    /** The text between the values that a form sends with `multiple`. */
    hiddenInputValuesDivider?: string;
    /** The props of the hidden input that a form sends. */
    hiddenInputProps?: Omit<HiddenInputProps, "type" | "value">;
    /** The props of the root's `<div>`, under the ones given to the component itself. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    /** Names the element with role `listbox`. The ids of the label and the messages follow it, and the root has none. */
    id?: string;
    /** Names the list, in place of its `label`. */
    "aria-label"?: string;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<ListboxProps>(listboxVariables)({
  ...groupDefaults,
  allowDeselect: true,
  checkIconPosition: "left",
  disabled: false,
  hiddenInputValuesDivider: ",",
  readOnly: false,
  searchPlaceholder: "Search",
  searchable: false,
  size: "sm",
  withAlignedLabels: true,
  withCheckIcon: true,
});

type FieldOfTheList = ReturnType<NonNullable<ReturnType<typeof useInputWrapper>>["claim"]>;

type HeldValue<Value> = Value | readonly Value[] | null;

function listOf<Value extends ComboboxOptionValue>(held: HeldValue<Value>): readonly Value[] {
  if (held === null) return [];
  return typeof held === "object" ? held : [held];
}

function ListField(props: {
  readonly id: string | undefined;
  readonly children: (field: FieldOfTheList | undefined) => JSX.Element;
}): JSX.Element {
  const field = useInputWrapper()?.claim({
    id: () => props.id,
    required: () => false,
    withAria: () => true,
    labelable: () => false,
  });
  return <>{props.children(field)}</>;
}

export function Listbox<
  Value extends ComboboxOptionValue = string,
  Multiple extends boolean = false,
>(rawProps: ListboxProps<Value, Multiple>) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const texts = createGroupTexts(props);
  const controller = createListboxController<string, boolean>();

  const held = createHeld<HeldValue<Value>>({
    value: () => props.value as HeldValue<Value> | undefined,
    defaultValue: () => props.defaultValue as HeldValue<Value> | undefined,
    finalValue: null,
    onChange: (next) => {
      if (props.value === undefined) landUserPress();
      (props.onChange as ((value: HeldValue<Value>) => void) | undefined)?.(next);
    },
  });
  const chosen = () => listOf(held.shown());
  const text = createSearchText(props);

  const data = createMemo(() => {
    const options = parsedComboboxData(props.data);
    return { options, lookup: lookupOf(options) };
  });
  const shown = createMemo(() =>
    props.searchable
      ? (props.filter ?? filteredByLabel)({
          options: data().options,
          search: text.search(),
          limit: Infinity,
        })
      : data().options,
  );
  const shownItems = createMemo(() => itemsOf(latest(shown)));
  const keys = createMemo(() =>
    listboxKeys([...data().lookup.keys(), ...chosen(), ...shownItems().map(({ value }) => value)]),
  );
  const most = () => (props.multiple ? (props.maxValues ?? Infinity) : Infinity);
  const isDisabled = ({ value, disabled }: ComboboxItem<Value>) =>
    disabled === true || isOverTheMost(chosen(), value, most());

  const choose = (asked: readonly string[]) => {
    const { valueOf } = keys();
    const values = asked.flatMap((key) => valueOf(key) ?? []);
    if (!props.multiple) {
      held.ask(values[0] ?? null);
      return;
    }
    const now = listOf(held.now());
    const shownNow = new Set(shownItems().map(({ value }) => value));
    const next = valuesOnceAsked(now, values, {
      isShown: (value) => shownNow.has(value),
      most: most(),
    });
    if (next.length === now.length && next.every((value) => now.includes(value))) return;
    held.ask(next);
  };
  const behaviour = createBehaviour(listbox, () => {
    const chosenKeys = chosen().map(keys().keyOf);
    const shared = {
      activation: "manual" as const,
      controller,
      deselectable: props.allowDeselect,
      disabled: props.disabled,
      readOnly: props.readOnly,
      required: props.required,
    };
    return props.multiple
      ? {
          ...shared,
          multiple: true as const,
          value: chosenKeys,
          onValueChange: (next: string[]) => choose(next),
        }
      : {
          ...shared,
          value: chosenKeys[0] ?? null,
          onValueChange: (next: string | null) => choose(next === null ? [] : [next]),
        };
  });
  const { root, part } = behaviour.bind(
    createParts(listboxVariables, styles, props, {
      keep: [
        ...inputWrapperKeys,
        "allowDeselect",
        "aria-label",
        "checkIconPosition",
        "children",
        "data",
        "defaultSearchValue",
        "defaultValue",
        "disabled",
        "filter",
        "form",
        "hiddenInputProps",
        "hiddenInputValuesDivider",
        "id",
        "maxValues",
        "multiple",
        "name",
        "nothingFoundMessage",
        "onChange",
        "onSearchChange",
        "readOnly",
        "renderOption",
        "searchPlaceholder",
        "searchValue",
        "searchable",
        "value",
        "withAlignedLabels",
        "withCheckIcon",
        "wrapperProps",
      ],
      variables: {
        "listbox-max-height": "maxHeight",
        "listbox-option-fz": "size",
        "listbox-option-padding": () => comboboxLength(props.size, "optionPadding"),
      },
      mod: () => [sizeMod(props.size), texts.marks()],
    }),
    {
      options: { slot: "root" },
      option: (item: () => ComboboxItem<Value>) => ({
        slot: "item",
        props: () => ({
          value: keys().keyOf(item().value),
          label: item().label,
          disabled: isDisabled(item()),
        }),
      }),
    },
  );
  const look = joinedLook(root, () => props.wrapperProps, theme);
  const message = children(() => props.nothingFoundMessage);
  const isEmpty = () => shownItems().at(0) === undefined;

  return (
    <div {...props.wrapperProps} {...root} {...look}>
      <InputWrapperContent
        carriers={{
          messages: carrierOf("Listbox", props, theme, { passesUnstyled: true }),
          field: () => undefined,
        }}
        wrapper={ownWrapperProps(props)}
        id={textId(props.id)}
        generatedId={texts.generatedId}
        label={texts.label()}
        description={texts.description()}
        error={texts.error()}
        success={texts.success()}
        withAria
        size={props.size}
        variant={props.variant}
      >
        <Show when={props.searchable}>
          <InputWrapperContext value={null}>
            <div {...part("search")}>
              <Input
                type="search"
                renderRoot={(control) => agentField("input", <input {...control} />)}
                autocomplete="off"
                aria-label={props.searchPlaceholder}
                placeholder={props.searchPlaceholder}
                size={props.size}
                disabled={props.disabled}
                unstyled={props.unstyled}
                value={text.search()}
                onInput={(event) => text.setSearch(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.isComposing || !["ArrowDown", "Enter"].includes(event.key)) return;
                  event.preventDefault();
                  controller.focus();
                }}
              />
            </div>
          </InputWrapperContext>
        </Show>
        <ListField id={textId(props.id)}>
          {(field) => (
            <div
              {...part("options")}
              id={field?.id()}
              aria-label={props["aria-label"]}
              aria-labelledby={props["aria-label"] === undefined ? field?.labelledBy() : undefined}
              aria-describedby={field?.describedBy()}
              aria-invalid={texts.marks().error ? "true" : undefined}
            >
              <ListboxOptions
                data={latest(shown)}
                look={props}
                unstyled={props.unstyled}
                isChosen={(value) => chosen().includes(value)}
                isDisabled={isDisabled}
                option={(item, content) => (
                  <div {...part("option", () => undefined, item)}>{content()}</div>
                )}
                group={(name, options) => {
                  const nameId = createUniqueId();
                  const shownName = children(name);
                  const isNamed = () => rendersSomething(shownName());
                  return (
                    <div
                      {...part("group")}
                      role="group"
                      aria-labelledby={isNamed() ? nameId : undefined}
                    >
                      <Show when={isNamed()}>
                        <div {...part("groupLabel")} id={nameId}>
                          {shownName()}
                        </div>
                      </Show>
                      {options()}
                    </div>
                  );
                }}
              />
            </div>
          )}
        </ListField>
        <Show when={isEmpty() && rendersSomething(message())}>
          <div {...part("empty")}>{message()}</div>
        </Show>
      </InputWrapperContent>
      <ComboboxHiddenInput
        name={props.name}
        form={props.form}
        disabled={props.disabled}
        valuesDivider={props.hiddenInputValuesDivider}
        {...props.hiddenInputProps}
        value={held.shown()}
      />
    </div>
  );
}

Listbox.classes = {
  root: stableClass("Listbox", "root"),
  label: stableClass("Listbox", "label"),
  required: stableClass("Listbox", "required"),
  description: stableClass("Listbox", "description"),
  error: stableClass("Listbox", "error"),
  success: stableClass("Listbox", "success"),
  search: stableClass("Listbox", "search"),
  options: stableClass("Listbox", "options"),
  option: stableClass("Listbox", "option"),
  empty: stableClass("Listbox", "empty"),
  group: stableClass("Listbox", "group"),
  groupLabel: stableClass("Listbox", "groupLabel"),
};
Listbox.extend = extend<ListboxProps>;
Listbox.withProps = withProps(Listbox);
