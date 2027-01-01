import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useStat } from "#/src/stat-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const affix = {
  color: tokens["--osechi-color-muted"],
  fontSize: "0.65em",
  fontWeight: tokens["--osechi-font-weight-medium"],
} as const;

const styles = stylex.create({
  root: {
    alignItems: "baseline",
    columnGap: "0.2em",
    color: tokens["--osechi-color-text"],
    display: "inline-flex",
    flexWrap: "wrap",
    fontSize: "var(--stat-value-fz)",
    fontVariantNumeric: "tabular-nums",
    fontWeight: tokens["--osechi-font-weight-bold"],
    lineHeight: 1.15,
    maxWidth: "100%",
  },
  prefix: affix,
  suffix: affix,
});

export type StatValueProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Stands before the value, smaller and fainter, such as a currency. */
    prefix?: JSX.Element;
    /** Stands after the value, smaller and fainter, such as a unit. */
    suffix?: JSX.Element;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<StatValueProps>("StatValue")({});

export function StatValue(rawProps: StatValueProps) {
  const props = withDefaults(defaults, rawProps);
  const stat = useStat("Stat.Value");
  const prefix = children(() => props.prefix);
  const suffix = children(() => props.suffix);
  const { root, part } = createParts("StatValue", styles, props, {
    keep: ["children", "prefix", "suffix"],
    carried: stat.carried({ root: "value", prefix: "prefix", suffix: "suffix" }),
  });
  return (
    <div {...root}>
      <Show when={rendersSomething(prefix())}>
        <span {...part("prefix")}>{prefix()}</span>
      </Show>
      {props.children}
      <Show when={rendersSomething(suffix())}>
        <span {...part("suffix")}>{suffix()}</span>
      </Show>
    </div>
  );
}

StatValue.classes = {
  root: stableClass("StatValue", "root"),
  prefix: stableClass("StatValue", "prefix"),
  suffix: stableClass("StatValue", "suffix"),
};
StatValue.extend = extend<StatValueProps>;
StatValue.withProps = withProps(StatValue);
