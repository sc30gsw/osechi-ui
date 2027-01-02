import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import { CheckIcon } from "#/src/check-icon.tsx";
import {
  type ComboboxItem,
  type ComboboxItemGroup,
  isGroup,
  type ParsedComboboxData,
} from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import type { OptionLook } from "#/src/options-dropdown.tsx";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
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

type ListboxOptionsProps<Value extends ComboboxOptionValue> = {
  readonly data: ParsedComboboxData<Value, JSX.Element>;
  readonly look: OptionLook<Value>;
  readonly unstyled: boolean | undefined;
  readonly isChosen: (value: Value) => boolean;
  readonly isDisabled: (item: ComboboxItem<Value>) => boolean;
  readonly option: (item: () => ComboboxItem<Value>, content: () => JSX.Element) => JSX.Element;
  readonly group: (name: () => JSX.Element, options: () => JSX.Element) => JSX.Element;
};

function ListboxOption<Value extends ComboboxOptionValue>(props: {
  readonly item: ComboboxItem<Value>;
  readonly of: ListboxOptionsProps<Value>;
}): JSX.Element {
  const isChosen = createMemo(() => props.of.isChosen(props.item.value));
  const isDisabled = createMemo(() => props.of.isDisabled(props.item));
  const looksLike = (name: keyof typeof styles) =>
    props.of.unstyled ? undefined : compiledClass(styles[name]);
  const checkAt = (position: "left" | "right") => (
    <Show when={props.of.look.withCheckIcon && props.of.look.checkIconPosition === position}>
      <Show
        when={isChosen()}
        fallback={
          <Show when={props.of.look.withAlignedLabels}>
            <span class={looksLike("check")} />
          </Show>
        }
      >
        <CheckIcon class={looksLike("check")} />
      </Show>
    </Show>
  );
  const content = () =>
    props.of.look.renderOption?.({
      option: { ...props.item, disabled: isDisabled() },
      checked: isChosen(),
    }) ?? (
      <>
        {checkAt("left")}
        <span class={looksLike("label")}>{props.item.label}</span>
        {checkAt("right")}
      </>
    );
  return <>{props.of.option(() => props.item, content)}</>;
}

function ListboxGroup<Value extends ComboboxOptionValue>(props: {
  readonly entry: ComboboxItemGroup<ComboboxItem<Value>, JSX.Element>;
  readonly of: ListboxOptionsProps<Value>;
}): JSX.Element {
  const options = () => (
    <For each={props.entry.items} keyed={(item) => item.value}>
      {(item) => <ListboxOption item={item()} of={props.of} />}
    </For>
  );
  return (
    <Show when={props.entry.items.length > 0}>
      {props.of.group(() => props.entry.group, options)}
    </Show>
  );
}

export function ListboxOptions<Value extends ComboboxOptionValue>(
  props: ListboxOptionsProps<Value>,
): JSX.Element {
  type Entry = ParsedComboboxData<Value, JSX.Element>[number];
  const groupIn = (entry: Entry) => (isGroup(entry) ? entry : undefined);
  const itemIn = (entry: Entry) => (isGroup(entry) ? undefined : entry);
  return (
    <For each={props.data} keyed={(entry) => (isGroup(entry) ? entry.group : entry.value)}>
      {(entry) => (
        <Show
          when={groupIn(entry())}
          fallback={
            <Show when={itemIn(entry())}>
              {(item) => <ListboxOption item={item()} of={props} />}
            </Show>
          }
        >
          {(group) => <ListboxGroup entry={group()} of={props} />}
        </Show>
      )}
    </For>
  );
}
