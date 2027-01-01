import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { type ToolbarOrientation, useToolbar } from "#/src/toolbar-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const horizontal =
  '[data-orientation="horizontal"]' satisfies `[data-orientation="${ToolbarOrientation}"]`;
const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ToolbarOrientation}"]`;
const inset = "calc(var(--toolbar-toggle-size) / 4)";

const styles = stylex.create({
  root: {
    alignSelf: "stretch",
    borderColor: tokens["--osechi-color-separator"],
    borderStyle: "solid",
    borderWidth: 0,
    borderInlineStartWidth: { default: null, [horizontal]: "0.0625rem" },
    borderTopWidth: { default: null, [vertical]: "0.0625rem" },
    boxSizing: "border-box",
    marginBlock: { default: 0, [horizontal]: inset },
    marginInline: { default: 0, [vertical]: inset },
  },
});

export type ToolbarDividerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Takes none: it is a line. */
    children?: never;
  }
>;

const defaults = defaultsOf<ToolbarDividerProps>("ToolbarDivider")({});

export function ToolbarDivider(rawProps: ToolbarDividerProps) {
  const props = withDefaults(defaults, rawProps);
  const toolbar = useToolbar("Toolbar.Divider");
  const { root } = toolbar.behaviour.bind(
    createParts("ToolbarDivider", styles, props, {
      keep: ["children"],
      mod: () => ({ orientation: toolbar.orientation() }),
      fallback: {
        "aria-orientation": () =>
          toolbar.orientation() === "vertical" ? "horizontal" : "vertical",
      },
      carried: toolbar.carried({ root: "divider" }),
    }),
    { root: { slot: "separator", ours: ["aria-orientation", "data-orientation", "data-slot"] } },
  );
  return <div {...root} />;
}

ToolbarDivider.classes = { root: stableClass("ToolbarDivider", "root") };
ToolbarDivider.extend = extend<ToolbarDividerProps>;
ToolbarDivider.withProps = withProps(ToolbarDivider);
