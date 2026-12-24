import type { JSX } from "@solidjs/web";
import { children, For, Show } from "solid-js";
import {
  type ComboboxData,
  type ComboboxItem,
  parsedComboboxData,
  type ParsedComboboxData,
  type ParsedComboboxGroup,
} from "#/src/combobox-data.ts";
import { rendersSomething } from "#/src/renders-something.ts";

function ItemOption(props: { readonly item: ComboboxItem }) {
  return (
    <option value={String(props.item.value)} disabled={props.item.disabled}>
      {props.item.label}
    </option>
  );
}

function GroupOptions(props: { readonly group: ParsedComboboxGroup }) {
  return (
    <optgroup label={props.group.group}>
      <For each={props.group.items} keyed={(item) => item.value}>
        {(item) => <ItemOption item={item()} />}
      </For>
    </optgroup>
  );
}

const groupIn = (entry: ParsedComboboxData[number]) => ("group" in entry ? entry : undefined);

const itemIn = (entry: ParsedComboboxData[number]) => ("group" in entry ? undefined : entry);

type NativeSelectOptionsProps = {
  readonly data: ComboboxData | null | undefined;
  readonly children: JSX.Element;
};

export function NativeSelectOptions(props: NativeSelectOptionsProps) {
  const own = children(() => props.children);
  return (
    <Show
      when={rendersSomething(own())}
      fallback={
        <For each={parsedComboboxData(props.data)} keyed={false}>
          {(entry) => (
            <Show
              when={groupIn(entry())}
              fallback={
                <Show when={itemIn(entry())}>{(item) => <ItemOption item={item()} />}</Show>
              }
            >
              {(group) => <GroupOptions group={group()} />}
            </Show>
          )}
        </For>
      }
    >
      {own()}
    </Show>
  );
}
