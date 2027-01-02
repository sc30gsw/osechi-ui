import { createMemo, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import type { useMenuCheckboxGroup } from "#/src/menu-context.ts";
import { createOnceLoaded } from "#/src/options-once-loaded.ts";
import { createShownValue } from "#/src/shown-value.ts";

type MenuCheckboxStateProps = {
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly onChange?: (checked: boolean) => void;
  readonly value?: string;
};

export function createMenuCheckboxState(
  props: MenuCheckboxStateProps,
  group: ReturnType<typeof useMenuCheckboxGroup>,
) {
  const inGroup = () => (props.value === undefined ? null : group);
  const hold = () => {
    const [checked, setChecked] = createShownValue<boolean>({
      value: () => props.checked ?? inGroup()?.has(props.value),
      defaultValue: () => props.defaultChecked,
      finalValue: false,
      onChange: (next) => props.onChange?.(next),
    });
    return { checked, asked: createAskedValue(checked, setChecked) };
  };
  const loaded = createOnceLoaded(() => props.defaultChecked);
  const held = createMemo(() => loaded() && untrack(hold));
  return {
    isLoaded: loaded,
    checked: () => held().checked(),
    select: () =>
      untrack(() => {
        const value = props.value;
        if (value !== undefined && group !== null && props.onChange === undefined) {
          group.press(value);
          return;
        }
        const { asked } = held();
        asked.ask(!asked.now());
      }),
  };
}
