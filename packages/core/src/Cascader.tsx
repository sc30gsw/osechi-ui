import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, For, latest, Show, untrack } from "solid-js";
import { labelCopyOf } from "#/src/cascader-label.ts";
import { cascaderColumnClasses, CascaderColumns } from "#/src/cascader-columns.tsx";
import {
  type CascaderFormatValueInput,
  type CascaderNode,
  type CascaderOption,
  flatNodes,
  isLastLevel,
  isText,
  keyOf,
  optionsOf,
  pathOf,
  pathOfKey,
} from "#/src/cascader-data.ts";
import type { CascaderSafeAreaPolygonOptions } from "#/src/cascader-hover.ts";
import { nodesAlong, parsedCascaderData } from "#/src/cascader-nodes.ts";
import { CheckIcon } from "#/src/check-icon.tsx";
import type { OsechiColor } from "#/src/colors.ts";
import type { ComboboxItem } from "#/src/combobox-data.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import { closeApartFromTheChoice } from "#/src/combobox-store.ts";
import { createCascaderStore } from "#/src/create-cascader.ts";
import { createSelectStore } from "#/src/create-select.ts";
import { createDirection } from "#/src/direction.tsx";
import { ifLoaded } from "#/src/if-loaded.ts";
import { isGiven } from "#/src/is-given.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { type HiddenInputProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { rem } from "#/src/length-units.ts";
import {
  createOptionField,
  dropdownClasses,
  optionFieldDefaults,
  type OptionFieldOwnProps,
  WithOptions,
} from "#/src/option-field.tsx";
import { plainText } from "#/src/options-filter.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createSearchedChoice } from "#/src/searched-choice.ts";
import { valueOnceSubmitted } from "#/src/select-states.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const finger = "@media (pointer: coarse)";
const mouse = "@media (hover: hover)";

const styles = stylex.create({
  root: {},
  dropdown: {},
  options: {},
  option: {},
  empty: {},
  group: {},
  groupLabel: {},
  columnsList: {
    alignItems: "stretch",
    display: "flex",
    maxWidth: "calc(100vw - 1rem)",
    overflowX: "auto",
    overscrollBehavior: "contain",
  },
  column: {
    borderInlineEndColor: {
      default: tokens["--osechi-color-separator"],
      "[data-last]": "transparent",
    },
    borderInlineEndStyle: "solid",
    borderInlineEndWidth: "0.0625rem",
    boxSizing: "content-box",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    padding: "var(--combobox-padding)",
    width: "var(--cascader-column-width, 12.5rem)",
  },
  columnScroll: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
  },
  columnsOverflow: {
    "--cascader-control-turn": {
      default: "90deg",
      '[data-position="end"]': "-90deg",
      [`:where(${writingDirection.rightToLeft})`]: {
        default: "-90deg",
        '[data-position="end"]': "90deg",
      },
    },
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      ":active": tokens["--osechi-color-default"],
      ":hover": { default: null, [mouse]: tokens["--osechi-color-default"] },
    },
    borderInlineEndColor: {
      default: null,
      '[data-position="start"]': tokens["--osechi-color-separator"],
    },
    borderInlineEndStyle: { default: null, '[data-position="start"]': "solid" },
    borderInlineEndWidth: { default: null, '[data-position="start"]': "0.0625rem" },
    color: {
      default: "inherit",
      "[data-position]": tokens["--osechi-color-muted"],
      "[data-position]:active": tokens["--osechi-color-text"],
      "[data-position]:hover": { default: null, [mouse]: tokens["--osechi-color-text"] },
    },
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    minWidth: { default: "1.75rem", [finger]: "2.5rem" },
  },
  columnOption: {
    backgroundColor: {
      default: null,
      "[data-in-path]": tokens["--osechi-color-default"],
    },
    minHeight: { default: null, [finger]: "2.5rem" },
  },
  columnOptionLabel: {
    flexBasis: 0,
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  columnOptionIcon: {
    color: tokens["--osechi-color-muted"],
    flexShrink: 0,
    transform: {
      default: "rotate(-90deg)",
      [`:where(${writingDirection.rightToLeft})`]: "rotate(90deg)",
    },
  },
  columnOptionCheck: {
    display: "flex",
    flexShrink: 0,
    height: "0.75em",
    width: "0.75em",
  },
  columnEmpty: {
    color: tokens["--osechi-color-muted"],
    padding: "var(--combobox-option-padding)",
    textAlign: "center",
  },
  flatOption: {
    alignItems: "center",
    display: "flex",
    flexGrow: 1,
    gap: "0.75rem",
    minWidth: 0,
  },
});

type OfTheOptionField = Omit<
  OptionFieldOwnProps,
  | "autoSelectOnBlur"
  | "floatingHeight"
  | "limit"
  | "scrollBehavior"
  | "selectFirstOptionOnChange"
  | "selectFirstOptionOnDropdownOpen"
  | "withScrollArea"
>;

export type CascaderProps = ElementProps<
  "input",
  typeof styles,
  OfTheOptionField & {
    children?: never;
    readonly?: never;
    /** The options, each with the options of its next column in `children`. */
    data?: readonly CascaderOption[];
    /** The values from the first column to the chosen option, `null` for none. A choice the app does not take is undone. */
    value?: readonly string[] | null;
    /** The path it starts with when no `value` is given, `null` for none. */
    defaultValue?: readonly string[] | null;
    /** Called with the new path and its options, `null` and an empty list when nothing is chosen any more. */
    onChange?: (value: string[] | null, options: readonly CascaderOption[]) => void;
    /** An option with a next column can be chosen too. */
    changeOnSelect?: boolean;
    /** Closes the dropdown after a choice, but not after one in a column that opens the next. Unless given, it closes when `allowDeselect` is `false`. */
    closeOnSelect?: boolean;
    /** Choosing the chosen option again leaves nothing chosen, but not while the text in the field differs from its path. */
    allowDeselect?: boolean;
    /** Marks the chosen option with a tick. */
    withCheckIcon?: boolean;
    /** The side of the label the tick is on. */
    checkIconPosition?: "left" | "right";
    /** Shows one column for each level. Otherwise the dropdown is one list of whole paths, as it is while the user searches. */
    withColumns?: boolean;
    /** What opens the next column: a press on an option, or the pointer over it. */
    expandTrigger?: "click" | "hover";
    /** With `expandTrigger="hover"`, keeps the next column while the pointer goes towards it over other options. */
    safeAreaPolygon?: boolean | CascaderSafeAreaPolygonOptions;
    /** Lets the user type in the field to find an option by its path. */
    searchable?: boolean;
    /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
    searchValue?: string;
    /** The text the field starts with when no `searchValue` is given, until the user leaves the field or chooses. */
    defaultSearchValue?: string;
    /** Called with the text of the field each time it changes, with `searchable` only: what the user types, or the path of the value, empty for none. Also called for a path shown from the start. */
    onSearchChange?: (value: string) => void;
    /** Says whether an option is shown for the text, given the options from the first column to it. Without it, those whose path has the text, whatever its case. */
    filter?: (query: string, options: readonly CascaderOption[]) => boolean;
    /** Renders the content of an option in the list of paths. `query` is the text in the field, which is that of the chosen path until the user types. */
    renderSearchOption?: (query: string, options: readonly CascaderOption[]) => JSX.Element;
    /** Gives the text of the field for a path. For a result that is not a text or a number, the field shows the labels of the path. */
    formatValue?: (input: CascaderFormatValueInput) => JSX.Element;
    /** Renders the label of an option in a column. `level` is `0` in the first one. */
    renderOption?: (option: CascaderOption, level: number) => JSX.Element;
    /** What stands between the labels of a path. The text of the field and the search take `/` for anything but a text or a number. */
    separator?: JSX.Element;
    /** The width of each column, a number of pixels or any CSS length. */
    columnWidth?: number | string;
    /** The most columns side by side; deeper ones take the place of the first. `0` for no limit. */
    maxDisplayedLevels?: number;
    /** Names the control that shows the columns hidden before the first shown one. */
    previousLevelsControlLabel?: string;
    /** Names the control that shows the columns hidden after the last shown one. */
    nextLevelsControlLabel?: string;
    /** Shown in the dropdown while it has no option. Without it, a dropdown with no option is not shown. */
    nothingFoundMessage?: JSX.Element;
    /** The colour of the chevron: a key of the theme's colours or any CSS colour. */
    chevronColor?: OsechiColor;
    /** The props of the hidden input that a form sends, with the values of the path between commas. */
    hiddenInputProps?: Omit<HiddenInputProps, "type" | "value">;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<CascaderProps>(
  "Cascader",
  inputFamily,
)({
  allowDeselect: true,
  changeOnSelect: false,
  checkIconPosition: "right",
  clearSectionMode: optionFieldDefaults.clearSectionMode,
  clearable: false,
  expandTrigger: "click",
  maxDisplayedLevels: 3,
  maxDropdownHeight: 260,
  nextLevelsControlLabel: "Show next levels",
  openOnFocus: true,
  previousLevelsControlLabel: "Show previous levels",
  readOnly: false,
  rightSectionPointerEvents: "none",
  safeAreaPolygon: true,
  searchable: false,
  separator: "/",
  size: "sm",
  withCheckIcon: true,
  withColumns: true,
});

const ownKeys = [
  "allowDeselect",
  "autocomplete",
  "changeOnSelect",
  "checkIconPosition",
  "chevronColor",
  "children",
  "clearButtonProps",
  "clearSectionMode",
  "clearable",
  "closeOnSelect",
  "columnWidth",
  "comboboxProps",
  "data",
  "defaultDropdownOpened",
  "defaultSearchValue",
  "defaultValue",
  "dropdownOpened",
  "expandTrigger",
  "filter",
  "form",
  "formatValue",
  "hiddenInputProps",
  "maxDisplayedLevels",
  "maxDropdownHeight",
  "name",
  "nextLevelsControlLabel",
  "nothingFoundMessage",
  "onChange",
  "onClear",
  "onDropdownClose",
  "onDropdownOpen",
  "onSearchChange",
  "openOnFocus",
  "previousLevelsControlLabel",
  "readOnly",
  "readonly",
  "renderOption",
  "renderSearchOption",
  "safeAreaPolygon",
  "scrollAreaProps",
  "searchValue",
  "searchable",
  "separator",
  "value",
  "withCheckIcon",
  "withColumns",
] as const;

export function Cascader(rawProps: CascaderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("Cascader", styles, props, {
    keep: ownKeys,
    wraps: Object.keys(InputBase.classes),
  });
  const direction = createDirection().dir;
  const nodes = createMemo(() => parsedCascaderData(props.data));
  const nodesNow = () => ifLoaded(nodes) ?? [];

  const separator = children(() => props.separator);
  const between = () => {
    const given = separator();
    return isText(given) && rendersSomething(given) ? String(given) : "/";
  };
  const hasSeparatorElement = () => !isText(separator()) && rendersSomething(separator());
  const pathText = (node: CascaderNode) =>
    node.chain.map(({ text }) => text).join(` ${between()} `);
  const shownText = (node: CascaderNode) => {
    const formatted = props.formatValue?.({ value: pathOf(node), options: optionsOf(node) });
    return isText(formatted) ? String(formatted) : pathText(node);
  };

  const select = createSelectStore<string>(
    {
      value: () => keyOf(props.value),
      get defaultValue() {
        return keyOf(props.defaultValue);
      },
      onChange: (key) => {
        const path = pathOfKey(key);
        const along = path === null ? [] : nodesAlong(nodesNow(), path);
        props.onChange?.(
          path,
          along.map(({ option }) => option),
        );
      },
      searchValue: () => props.searchValue,
      get defaultSearchValue() {
        return props.defaultSearchValue;
      },
      get onSearchChange() {
        return props.searchable ? props.onSearchChange : undefined;
      },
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
    },
    { keepsTypedWhileOpen: true },
  );

  const flat = createMemo(() => flatNodes(nodes()));
  const isChoosable = (node: CascaderNode) => props.changeOnSelect || isLastLevel(node);
  const byKey = createMemo(() => new Map(flat().map((node) => [node.key, node])));
  const itemOf = (node: CascaderNode, value = node.key): ComboboxItem => ({
    value,
    disabled: node.disabled,
    get label() {
      return shownText(node);
    },
  });
  const lookup = createMemo(() => {
    const items = new Map(flat().map((node) => [node.key, itemOf(node)]));
    const key = select.value();
    if (key === null || items.has(key)) return items;
    const known = nodesAlong(nodes(), pathOfKey(key) ?? []).at(-1);
    return known === undefined ? items : items.set(key, itemOf(known, key));
  });
  const { isEdited, empty, hearEdit } = createSearchedChoice({
    store: select,
    lookup,
    isChoosable: (key) => {
      const node = ifLoaded(byKey)?.get(key);
      return node !== undefined && isChoosable(node);
    },
    of: props,
  });

  const isSearching = () => isEdited() && plainText(select.search()).length > 0;
  const isFlat = createMemo(() => !props.withColumns || isSearching());

  const matches = (node: CascaderNode) => {
    const query = select.search();
    if (props.filter !== undefined) return props.filter(query, optionsOf(node));
    return plainText(pathText(node)).includes(plainText(query));
  };
  const shown = createMemo(() =>
    flat()
      .filter(isChoosable)
      .filter((node) => !isSearching() || matches(node))
      .map((node) => itemOf(node)),
  );

  const submit = (node: CascaderNode, staysOpen: boolean) => {
    const held = select.getValue();
    const next = valueOnceSubmitted(held, node.key, props.allowDeselect && !untrack(isEdited));
    if (next !== held) select.setValue(next);
    select.resetSearch();
    if (!staysOpen && (props.closeOnSelect ?? !props.allowDeselect)) {
      closeApartFromTheChoice(select);
    }
  };
  const store = createCascaderStore({
    select,
    nodes,
    isFlat,
    mostLevels: () => props.maxDisplayedLevels,
    changeOnSelect: () => props.changeOnSelect,
    submit,
  });

  const field = createOptionField({
    of: props,
    store: store.field,
    text: () => select.search(),
    takesText: () => props.searchable,
    isSearching,
    withChevron: true,
    hasValue: () => isGiven(select.value()),
    onEdited: hearEdit,
    onEmptied: () => {
      empty();
      store.followTheValue();
    },
    onLeft: select.resetSearch,
    onKeyDown: (event) => {
      if (untrack(field.canInteract)) store.hearKey(event, untrack(direction) === "rtl");
    },
  });

  const isChosen = (node: CascaderNode) => select.value() === node.key;
  const check = (node: CascaderNode, side: "left" | "right") => (
    <Show when={props.withCheckIcon && props.checkIconPosition === side && isChosen(node)}>
      <span {...part("columnOptionCheck")}>
        <CheckIcon size="100%" />
      </span>
    </Show>
  );
  const pathContent = (node: CascaderNode) => (
    <For each={node.chain}>
      {(each, index) => (
        <>
          <Show when={index() > 0}>
            {" "}
            <span data-cascader-separator="">
              {hasSeparatorElement() ? props.separator : between()}
            </span>{" "}
          </Show>
          {labelCopyOf(each)}
        </>
      )}
    </For>
  );
  const flatContent = (key: string) => (
    <Show when={byKey().get(key)}>
      {(node) => (
        <span {...part("flatOption")}>
          {check(node(), "left")}
          <span {...part("columnOptionLabel")}>
            {props.renderSearchOption?.(select.search(), optionsOf(node())) ?? pathContent(node())}
          </span>
          {check(node(), "right")}
        </span>
      )}
    </Show>
  );

  return (
    <WithOptions
      field={field}
      part={part}
      data={latest(shown)}
      look={{ renderOption: ({ option }) => flatContent(option.value) }}
      isChecked={(key) => key === select.value()}
      nothingFoundMessage={props.nothingFoundMessage}
      onSubmitted={(key) => {
        const node = ifLoaded(byKey)?.get(key);
        if (node !== undefined) store.choose(node);
      }}
      layout={{ position: "bottom-start", width: isFlat() ? "target" : "max-content" }}
      body={
        isFlat()
          ? undefined
          : {
              padding: 0,
              render: (nothingFoundMessage) => (
                <CascaderColumns
                  store={store}
                  part={part}
                  check={check}
                  isChosen={isChosen}
                  expandTrigger={props.expandTrigger}
                  safeAreaPolygon={props.safeAreaPolygon}
                  renderOption={props.renderOption}
                  columnWidth={props.columnWidth === undefined ? undefined : rem(props.columnWidth)}
                  previousLevelsControlLabel={props.previousLevelsControlLabel}
                  nextLevelsControlLabel={props.nextLevelsControlLabel}
                  maxDropdownHeight={props.maxDropdownHeight}
                  scrollAreaProps={props.scrollAreaProps}
                  nothingFoundMessage={nothingFoundMessage()}
                  labelledBy={field.labelId()}
                  label={textId(props["aria-label"])}
                  unstyled={props.unstyled}
                />
              ),
            }
      }
      hiddenInput={
        <ComboboxHiddenInput
          name={props.name}
          form={props.form}
          disabled={props.disabled}
          {...props.hiddenInputProps}
          value={pathOfKey(select.value())}
        />
      }
    >
      <InputBase {...root} {...field.input} />
    </WithOptions>
  );
}

Cascader.classes = {
  ...stableClassesLike("Cascader", InputBase.classes),
  ...dropdownClasses("Cascader"),
  ...cascaderColumnClasses,
};
Cascader.extend = extend<CascaderProps>;
Cascader.withProps = withProps(Cascader);
