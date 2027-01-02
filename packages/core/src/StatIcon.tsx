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
import { StatIconRoot } from "#/src/stat-icon-root.tsx";
import { useStat } from "#/src/stat-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    borderRadius: tokens["--osechi-radius-lg"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-muted"],
    display: "inline-flex",
    flexShrink: 0,
    height: "var(--stat-icon-size)",
    justifyContent: "center",
    width: "var(--stat-icon-size)",
  },
});

export type StatIconProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<StatIconProps>("StatIcon")({});

export function StatIcon(rawProps: StatIconProps) {
  const props = withDefaults(defaults, rawProps);
  const stat = useStat("Stat.Icon");
  const { root } = createParts("StatIcon", styles, props, {
    carried: stat.carried({ root: "icon" }),
  });
  return <StatIconRoot root={root} mark={stat.asIcon} />;
}

StatIcon.classes = { root: stableClass("StatIcon", "root") };
StatIcon.extend = extend<StatIconProps>;
StatIcon.withProps = withProps(StatIcon);
