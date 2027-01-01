import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, For, latest, Show, untrack } from "solid-js";
import { CheckIcon } from "#/src/check-icon.tsx";
import {
  type ComboboxItem,
  type ComboboxItemGroup,
  isGroup,
  type ParsedComboboxData,
} from "#/src/combobox-data.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { ComboboxDropdown, type ComboboxDropdownProps } from "#/src/ComboboxDropdown.tsx";
import { ComboboxEmpty } from "#/src/ComboboxEmpty.tsx";
import { ComboboxGroup } from "#/src/ComboboxGroup.tsx";
import { ComboboxOption } from "#/src/ComboboxOption.tsx";
import { ComboboxOptions } from "#/src/ComboboxOptions.tsx";
import { iconBox } from "#/src/headless-look.ts";
import { itemsOf } from "#/src/options-filter.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { OptionsScrollArea } from "#/src/options-scroll-area.tsx";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";

const styles = stylex.create({
  area: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
    minHeight: 0,
  },
  shared: {
    display: { default: null, '[data-floating-height="viewport"]': "flex" },
    flexDirection: "column",
  },
  option: {
    minHeight: {
      default: null,
      "@media (pointer: coarse)": "2.5rem",
    },
  },
  label: {
    flexBasis: 0,
    flexGrow: 1,
    minWidth: 0,
  },
  check: {
    flexShrink: 0,
    height: "0.75em",
    width: "0.75em",
  },
});

/** @public */
export type RenderedOption<Value extends ComboboxOptionValue = string> = {
  readonly option: ComboboxItem<Value>;
  readonly checked: boolean;
};

export type OptionLook<Value extends ComboboxOptionValue> = {
  readonly withCheckIcon?: boolean;
  readonly withAlignedLabels?: boolean;
  readonly checkIconPosition?: "left" | "right";
  readonly renderOption?: (rendered: RenderedOption<Value>) => JSX.Element;
};

export type DropdownBody = {
  readonly padding?: ComboboxDropdownProps["p"];
  readonly render: (nothingFoundMessage: () => JSX.Element) => JSX.Element;
};

type OptionsDropdownProps<Value extends ComboboxOptionValue> = {
  readonly data: ParsedComboboxData<Value, JSX.Element>;
  readonly look: OptionLook<Value>;
  readonly isChecked?: (value: Value) => boolean;
  readonly isRefused?: ((value: Value) => boolean) | undefined;
  readonly onRefused?: ((value: Value) => void) | undefined;
  readonly hidden?: boolean;
  readonly multiple?: boolean;
  readonly search?: JSX.Element;
  readonly body?: DropdownBody | undefined;
  readonly nothingFoundMessage: JSX.Element;
  readonly labelledBy: string | undefined;
  readonly label: string | undefined;
  readonly unstyled: boolean | undefined;
  readonly withScrollArea: boolean | undefined;
  readonly maxDropdownHeight: string | number;
  readonly scrollAreaProps: Omit<ScrollAreaAutosizeProps, "children"> | undefined;
};

function OptionContent<Value extends ComboboxOptionValue>(props: {
  readonly item: ComboboxItem<Value>;
  readonly look: OptionLook<Value>;
  readonly checked: boolean;
  readonly unstyled: boolean | undefined;
}): JSX.Element {
  const looksLike = (name: keyof typeof styles) =>
    props.unstyled ? undefined : compiledClass(styles[name]);
  const checkAt = (position: "left" | "right") => (
    <Show when={props.look.withCheckIcon && (props.look.checkIconPosition ?? "left") === position}>
      <Show
        when={props.checked}
        fallback={
          <Show when={props.look.withAlignedLabels}>
            <span class={looksLike("check")} />
          </Show>
        }
      >
        <CheckIcon {...iconBox(undefined)} class={looksLike("check")} />
      </Show>
    </Show>
  );
  return (
    <>
      {checkAt("left")}
      <span class={looksLike("label")}>{props.item.label}</span>
      {checkAt("right")}
    </>
  );
}

function DropdownOption<Value extends ComboboxOptionValue>(props: {
  readonly item: ComboboxItem<Value>;
  readonly of: OptionsDropdownProps<Value>;
}): JSX.Element {
  const isChecked = createMemo(() => props.of.isChecked?.(props.item.value));
  const active = () => latest(isChecked);
  const checked = () => active() === true;
  const isRefused = () => !props.item.disabled && props.of.isRefused?.(props.item.value) === true;
  const isDisabled = () => props.item.disabled === true || isRefused();
  return (
    <ComboboxOption
      value={props.item.value}
      disabled={isDisabled()}
      active={active()}
      mod={{ checked: checked() }}
      class={props.of.unstyled ? undefined : compiledClass(styles.option)}
      ref={(option: HTMLElement) => {
        option.addEventListener("click", () => {
          if (untrack(isRefused)) props.of.onRefused?.(props.item.value);
        });
      }}
    >
      {props.of.look.renderOption?.({
        option: isRefused() ? { ...props.item, disabled: true } : props.item,
        checked: checked(),
      }) ?? (
        <OptionContent
          item={props.item}
          look={props.of.look}
          checked={checked()}
          unstyled={props.of.unstyled}
        />
      )}
    </ComboboxOption>
  );
}

export function OptionsDropdown<Value extends ComboboxOptionValue>(
  props: OptionsDropdownProps<Value>,
): JSX.Element {
  const combobox = useCombobox("OptionsDropdown");
  const message = children(() => props.nothingFoundMessage);
  const search = children(() => props.search);
  const hasSearch = () => rendersSomething(search());
  const isEmpty = () => itemsOf(props.data).length === 0;
  const groupIn = (entry: ParsedComboboxData<Value, JSX.Element>[number]) =>
    isGroup(entry) ? entry : undefined;
  const itemIn = (entry: ParsedComboboxData<Value, JSX.Element>[number]) =>
    isGroup(entry) ? undefined : entry;
  const keyOf = (entry: ParsedComboboxData<Value, JSX.Element>[number]) =>
    isGroup(entry) ? entry.group : entry.value;
  const items = (list: () => readonly ComboboxItem<Value>[]) => (
    <For each={list()} keyed={(item) => item.value}>
      {(item) => <DropdownOption item={item()} of={props} />}
    </For>
  );
  const group = (entry: () => ComboboxItemGroup<ComboboxItem<Value>, JSX.Element>) => (
    <ComboboxGroup label={entry().group}>{items(() => entry().items)}</ComboboxGroup>
  );
  const options = () => (
    <For each={props.data} keyed={keyOf}>
      {(entry) => (
        <Show
          when={groupIn(entry())}
          fallback={
            <Show when={itemIn(entry())}>
              {(item) => <DropdownOption item={item()} of={props} />}
            </Show>
          }
        >
          {(found) => group(found)}
        </Show>
      )}
    </For>
  );
  const list = () => (
    <>
      <ComboboxOptions
        labelledBy={props.labelledBy}
        aria-label={props.label}
        aria-multiselectable={props.multiple ? "true" : undefined}
      >
        {options()}
      </ComboboxOptions>
      <Show when={isEmpty() && rendersSomething(message())}>
        <ComboboxEmpty>{message()}</ComboboxEmpty>
      </Show>
    </>
  );
  const area = () => (
    <Show when={props.withScrollArea !== false} fallback={list()}>
      <OptionsScrollArea
        maxDropdownHeight={props.maxDropdownHeight}
        class={props.unstyled ? undefined : compiledClass(styles.area)}
        {...props.scrollAreaProps}
      >
        {list()}
      </OptionsScrollArea>
    </Show>
  );
  return (
    <ComboboxDropdown
      p={props.unstyled ? undefined : props.body?.padding}
      hidden={props.hidden || (isEmpty() && !hasSearch() && !rendersSomething(message()))}
      class={hasSearch() && !props.unstyled ? compiledClass(styles.shared) : undefined}
      onMouseDown={(event) => {
        if (event.target !== combobox.store.searchInput()) event.preventDefault();
      }}
    >
      {search()}
      <Show when={props.body !== undefined} fallback={area()}>
        {props.body?.render(message)}
      </Show>
    </ComboboxDropdown>
  );
}
