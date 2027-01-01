import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { JSX } from "@solidjs/web";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { ToolbarJoins, useToolbar } from "#/src/toolbar-context.ts";
import { toolbarGroupLook } from "#/src/toolbar-group-look.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(toolbarGroupLook, own);

export type ToolbarGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The toggles to join: only the outer corners of the first and the last are round. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ToolbarGroupProps>("ToolbarGroup")({});

export function ToolbarGroup(rawProps: ToolbarGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const toolbar = useToolbar("Toolbar.Group");
  const { root } = toolbar.behaviour.bind(
    createParts("ToolbarGroup", styles, props, {
      keep: ["children"],
      mod: () => ({ orientation: toolbar.orientation() }),
      carried: toolbar.carried({ root: "group" }),
    }),
    { root: { slot: "group", ours: ["data-orientation", "data-slot"] } },
  );
  return (
    <div {...root}>
      <ToolbarJoins value={true}>{props.children}</ToolbarJoins>
    </div>
  );
}

ToolbarGroup.classes = { root: stableClass("ToolbarGroup", "root") };
ToolbarGroup.extend = extend<ToolbarGroupProps>;
ToolbarGroup.withProps = withProps(ToolbarGroup);
