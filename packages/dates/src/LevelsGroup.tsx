import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { children } from "solid-js";
import type { CalendarHeaderProps } from "#/src/CalendarHeader.tsx";

const styles = stylex.create({
  root: {
    display: { default: "flex", "[data-full-width]": "grid" },
    gap: tokens["--osechi-spacing-md"],
    gridAutoColumns: { default: null, "[data-full-width]": "1fr" },
    gridAutoFlow: { default: null, "[data-full-width]": "column" },
    width: { default: null, "[data-full-width]": "100%" },
  },
});

export type LevelsGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Written on the root as `data-size`. It sizes nothing: each level takes a `size` of its own. */
    size?: CalendarHeaderProps["size"];
    /** Fills the width of the parent, which the levels share evenly. */
    fullWidth?: boolean;
  }
>;

const defaults = defaultsOf<LevelsGroupProps>("LevelsGroup")({});

export function LevelsGroup(rawProps: LevelsGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("LevelsGroup", styles, props, {
    keep: ["size", "fullWidth", "children"],
    mod: () => [sizeMod(props.size), { fullWidth: props.fullWidth }],
  });
  const levels = children(() => props.children);
  return <div {...root}>{levels()}</div>;
}

LevelsGroup.classes = { root: stableClass("LevelsGroup", "root") };
LevelsGroup.extend = extend<LevelsGroupProps>;
LevelsGroup.withProps = withProps(LevelsGroup);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    LevelsGroup: LevelsGroupProps;
  }
}
