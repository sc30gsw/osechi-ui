import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { createGroupValues } from "#/src/group-values.ts";
import { MenuCheckboxGroupContext } from "#/src/menu-context.ts";
import { createOnceLoaded } from "#/src/options-once-loaded.ts";

/** @public */
export type MenuCheckboxGroupProps = {
  /** The values of the checked items. Giving it makes the group controlled: it changes only when this does. */
  value?: readonly string[];
  /** The values checked at first, when no `value` is given. It starts from this again each time the Menu opens, unless the Menu has `keepMounted`. */
  defaultValue?: readonly string[];
  /** Called with the values that a press on an item asks for: its value at the end, or taken out. */
  onChange?: (value: string[]) => void;
  /** Each `Menu.CheckboxItem` of the group, and what stands between them. */
  children?: JSX.Element;
};

/** @public */
export function MenuCheckboxGroup(props: MenuCheckboxGroupProps): JSX.Element {
  const loaded = createOnceLoaded(() => props.defaultValue);
  return (
    <Show when={loaded()}>
      <LoadedGroup {...props} />
    </Show>
  );
}

function LoadedGroup(props: MenuCheckboxGroupProps): JSX.Element {
  const { has, press } = createGroupValues<string>(props);
  return (
    <MenuCheckboxGroupContext value={{ has, press }}>{props.children}</MenuCheckboxGroupContext>
  );
}
