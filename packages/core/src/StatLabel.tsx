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
import { useStat } from "#/src/stat-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-muted"],
    fontSize: "var(--stat-label-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1.3,
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

export type StatLabelProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<StatLabelProps>("StatLabel")({});

export function StatLabel(rawProps: StatLabelProps) {
  const props = withDefaults(defaults, rawProps);
  const stat = useStat("Stat.Label");
  const { root } = createParts("StatLabel", styles, props, {
    carried: stat.carried({ root: "label" }),
  });
  return <div {...root} />;
}

StatLabel.classes = { root: stableClass("StatLabel", "root") };
StatLabel.extend = extend<StatLabelProps>;
StatLabel.withProps = withProps(StatLabel);
