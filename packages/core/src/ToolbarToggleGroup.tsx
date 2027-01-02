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
import { ToolbarJoins, ToolbarToggleGroupContext, useToolbar } from "#/src/toolbar-context.ts";
import { createToolbarGroup } from "#/src/toolbar-group.ts";
import { toolbarGroupLook } from "#/src/toolbar-group-look.ts";
import { createToggleGroupValues } from "#/src/toolbar-toggle-group.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(toolbarGroupLook, own);

type ToggleGroupValueProps =
  | {
      /** `single` turns on one item at most, `multiple` any number of them. */
      type: "single";
      /** The value of the item that is on, `null` for none, or with `multiple` an array of them. The group shows it, and changes only when it does. */
      value?: string | null;
      /** What is on at the start when no `value` is given. */
      defaultValue?: string | null;
      /** Called with the value of the item pressed, or `null` when it was on. With `multiple` it is called with all of them: the one pressed is added at the end, or taken out. */
      onChange?: (value: string | null) => void;
    }
  | {
      type: "multiple";
      value?: readonly string[];
      defaultValue?: readonly string[];
      onChange?: (value: string[]) => void;
    };

export type ToolbarToggleGroupProps = ElementProps<
  "div",
  typeof styles,
  ToggleGroupValueProps & {
    /** Disables every item of the group. */
    disabled?: boolean;
    /** The `Toolbar.ToggleItem`s. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ToolbarToggleGroupProps>("ToolbarToggleGroup")({});

export function ToolbarToggleGroup(rawProps: ToolbarToggleGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const group = createToolbarGroup(useToolbar("Toolbar.ToggleGroup"));
  const values = createToggleGroupValues(props as ToolbarToggleGroupProps);
  const { root } = group.behaviour.bind(
    createParts("ToolbarToggleGroup", styles, props, {
      ...group.options,
      keep: ["children", "defaultValue", "disabled", "onChange", "type", "value"],
    }),
    { root: group.root },
  );
  return (
    <div {...root}>
      <ToolbarJoins value={true}>
        <ToolbarToggleGroupContext value={{ ...values, disabled: () => props.disabled === true }}>
          {props.children}
        </ToolbarToggleGroupContext>
      </ToolbarJoins>
    </div>
  );
}

ToolbarToggleGroup.classes = { root: stableClass("ToolbarToggleGroup", "root") };
ToolbarToggleGroup.extend = extend<ToolbarToggleGroupProps>;
ToolbarToggleGroup.withProps = withProps(ToolbarToggleGroup);
