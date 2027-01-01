import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { useActionBar } from "#/src/action-bar-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignSelf: "stretch",
    backgroundColor: tokens["--osechi-color-separator"],
    flexShrink: 0,
    marginBlock: "0.5rem",
    minHeight: "1rem",
    width: "1px",
  },
});

export type ActionBarDividerProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ActionBarDividerProps>("ActionBarDivider")({});

export function ActionBarDivider(rawProps: ActionBarDividerProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const bar = useActionBar("ActionBar.Divider");
  const { root } = createParts("ActionBarDivider", styles, props, {
    carried: bar.carried({ root: "divider" }),
    own: { role: "separator", "aria-orientation": "vertical" },
  });
  return <div {...root} />;
}

ActionBarDivider.classes = { root: stableClass("ActionBarDivider", "root") };
ActionBarDivider.extend = extend<ActionBarDividerProps>;
ActionBarDivider.withProps = withProps(ActionBarDivider);
