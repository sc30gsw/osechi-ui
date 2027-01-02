import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useToolbar, useToolbarToggleGroup } from "#/src/toolbar-context.ts";
import { createToolbarToggle } from "#/src/toolbar-toggle.ts";
import { toolbarToggleLook } from "#/src/toolbar-toggle-look.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(toolbarToggleLook, own);

export type ToolbarToggleItemProps = ElementProps<
  "button",
  typeof styles,
  {
    /** What the item stands for in the value of its `Toolbar.ToggleGroup`. */
    value: string;
    /** Takes no press, and no key of the toolbar reaches it. A disabled group disables it too. */
    disabled?: boolean;
    /** As wide as its content instead of square. */
    autoWidth?: boolean;
    /** Always a button that submits nothing. */
    type?: never;
    /** An icon has no text, so name an item that holds only an icon with `aria-label`. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ToolbarToggleItemProps>("ToolbarToggleItem")({});

export function ToolbarToggleItem(rawProps: ToolbarToggleItemProps) {
  const props = withDefaults(defaults, rawProps);
  const toolbar = useToolbar("Toolbar.ToggleItem");
  const group = useToolbarToggleGroup("Toolbar.ToggleItem");
  const toggle = createToolbarToggle(toolbar, props, {
    drawnAs: { component: "button" },
    active: () => group.has(props.value),
    disabled: () => props.disabled === true || group.disabled(),
    press: () => group.press(props.value),
  });
  const { root } = toggle.behaviour.bind(
    createParts("ToolbarToggleItem", styles, props, {
      ...toggle.options,
      keep: ["autoWidth", "children", "disabled", "type", "value"],
    }),
    { root: toggle.root },
  );
  return (
    <button {...root} {...toggle.attributes(root.tabindex)}>
      {props.children}
    </button>
  );
}

ToolbarToggleItem.classes = { root: stableClass("ToolbarToggleItem", "root") };
ToolbarToggleItem.extend = extend<ToolbarToggleItemProps>;
ToolbarToggleItem.withProps = withProps(ToolbarToggleItem);
