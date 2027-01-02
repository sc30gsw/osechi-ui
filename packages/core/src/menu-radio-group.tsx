import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { MenuRadioGroupContext } from "#/src/menu-context.ts";
import { createOnceLoaded } from "#/src/options-once-loaded.ts";
import { createShownValue } from "#/src/shown-value.ts";

/** @public */
export type MenuRadioGroupProps = {
  /** The value of the checked item, and `null` for none. Giving it makes the group controlled: it changes only when this does. */
  value?: string | null;
  /** The value checked at first, when no `value` is given. It starts from this again each time the Menu opens, unless the Menu has `keepMounted`. */
  defaultValue?: string | null;
  /** Called with the value of the item that a press asks for. A press on the checked item does not call it. */
  onChange?: (value: string) => void;
  /** Each `Menu.RadioItem` of the group, and what stands between them. */
  children?: JSX.Element;
};

/** @public */
export function MenuRadioGroup(props: MenuRadioGroupProps): JSX.Element {
  const loaded = createOnceLoaded(() => props.defaultValue);
  return (
    <Show when={loaded()}>
      <LoadedGroup {...props} />
    </Show>
  );
}

function LoadedGroup(props: MenuRadioGroupProps): JSX.Element {
  const [value, setValue] = createShownValue<string | null>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: null,
    onChange: (next) => {
      if (next !== null) props.onChange?.(next);
    },
  });
  const asked = createAskedValue(value, setValue);
  const group = {
    has: (item: unknown) => value() === item,
    press: (item: string) =>
      untrack(() => {
        if (asked.now() !== item) asked.ask(item);
      }),
  };
  return <MenuRadioGroupContext value={group}>{props.children}</MenuRadioGroupContext>;
}
