import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createBehaviour, meter } from "#/src/headless.ts";
import { meterShare, meterTone, type MeterTone } from "#/src/meter-range.ts";
import { meterVariables } from "#/src/Meter.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const forcedColors = "@media (forced-colors: active)";

const good = '[data-tone="good"]' satisfies `[data-tone="${MeterTone}"]`;
const fair = '[data-tone="fair"]' satisfies `[data-tone="${MeterTone}"]`;
const poor = '[data-tone="poor"]' satisfies `[data-tone="${MeterTone}"]`;

const styles = stylex.create({
  root: {
    "--meter-color": {
      default: "var(--osechic-shade-filled)",
      [good]: tokens["--osechi-color-green-6"],
      [fair]: tokens["--osechi-color-yellow-6"],
      [poor]: tokens["--osechi-color-red-6"],
    },
    "--meter-size": tokens["--osechi-progress-size-md"],
    boxSizing: "border-box",
    columnGap: tokens["--osechi-spacing-xs"],
    display: "grid",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    gridTemplateColumns: "minmax(0, 1fr) auto",
    lineHeight: tokens["--osechi-line-height-sm"],
    rowGap: "0.25rem",
  },
  label: {
    gridColumn: "1",
    overflowWrap: "anywhere",
  },
  value: {
    alignSelf: "end",
    fontVariantNumeric: "tabular-nums",
    gridColumn: "2",
  },
  track: {
    borderColor: "CanvasText",
    backgroundColor: `var(--osechi-color-track, ${tokens["--osechi-color-default"]})`,
    borderRadius: "var(--meter-radius, var(--osechi-radius-default, calc(var(--meter-size) / 2)))",
    borderStyle: "solid",
    borderWidth: { default: 0, [forcedColors]: "0.0625rem" },
    boxSizing: "border-box",
    gridColumn: "1 / -1",
    height: "var(--meter-size)",
    overflow: "hidden",
  },
  bar: {
    backgroundColor: { default: "var(--meter-color)", [forcedColors]: "Highlight" },
    borderRadius: "inherit",
    forcedColorAdjust: "none",
    height: "100%",
    transitionDuration: "var(--meter-transition-duration, 300ms)",
    transitionProperty: {
      default: "width, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--meter-share)",
  },
});

export type MeterProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The amount. One outside `min` and `max` fills the track as the nearer end does, and one that is no finite number, such as 0 / 0, as `min` does. */
    value: number;
    /** The least amount, 0 unless given. */
    min?: number;
    /** The greatest amount, 100 unless given. */
    max?: number;
    /** Where the low part of the range ends. With `low` or `high` the fill is green in the part that holds `optimum`, yellow in the part beside it and red in the part beyond, unless `color` is given. Where the state matters, say it in `label` or `format` too, because a colour alone does not reach everyone. */
    low?: number;
    /** Where the high part of the range starts. */
    high?: number;
    /** The best amount, the middle of the range unless given. Below `low`, less is better, as for a disk that fills up. Above `high`, more is better, as for a battery. */
    optimum?: number;
    /** What is measured, above the track. It names the meter. Without it, give an `aria-label`. */
    label?: JSX.Element;
    /** Writes the amount above the track, at the end of the line. */
    withValue?: boolean;
    /** The text of the amount, which a screen reader reads too, such as `(value) => value + " of 20 GB"`. Unless given, it is the filled share, such as 40%. */
    format?: (value: number) => string;
    /** The height of the track: a key of the `progress-size` scale (`md` unless given), a number of pixels or any CSS length. */
    size?: VariableProp<typeof meterVariables, "meter-size">;
    /** The corners of the track and of its fill: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none half of `size`. */
    radius?: VariableProp<typeof meterVariables, "meter-radius">;
    /** A palette, at the theme's `primaryShade`, a palette's shade or any CSS colour. Unless given, the one that `low` and `high` lead to, or the primary palette. */
    color?: OsechiColor;
    /** Milliseconds the fill takes to reach a new amount, 300 unless given. Under `prefers-reduced-motion: reduce` it changes at once. */
    transitionDuration?: number;
    children?: never;
  }
>;

const defaults = defaultsOf<MeterProps>(meterVariables)({ min: 0, max: 100 });

export function Meter(rawProps: MeterProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const hasLabel = () => rendersSomething(label());
  const given = (name: string) =>
    givenUnder(props, name) ?? givenUnder(props.attributes?.root, name);
  const generatedId = `${createUniqueId()}-label`;
  const labelId = () => textId(givenUnder(props.attributes?.label, "id")) ?? generatedId;
  const value = () => (Number.isFinite(props.value) ? props.value : props.min);
  const range = () => ({
    value: value(),
    min: props.min,
    max: props.max,
    low: props.low,
    high: props.high,
    optimum: props.optimum,
  });
  const share = () => meterShare(range());
  const text = () => props.format?.(value()) ?? `${Math.round(share())}%`;
  const behaviour = createBehaviour(meter, () => ({
    value: value(),
    min: props.min,
    max: props.max,
    getValueLabel: text,
  }));
  const { root, part } = behaviour.bind(
    createParts(meterVariables, styles, props, {
      keep: [
        "value",
        "min",
        "max",
        "low",
        "high",
        "optimum",
        "label",
        "withValue",
        "format",
        "color",
        "transitionDuration",
        "children",
      ],
      variables: {
        "meter-radius": "radius",
        "meter-share": () => `${share()}%`,
        "meter-size": "size",
        "meter-transition-duration": ({ transitionDuration }) =>
          transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
      },
      color: { filled: { color: "--meter-color" }, orPrimary: true },
      mod: () => [sizeMod(props.size), { tone: meterTone(range()) }],
      fallback: {
        "aria-labelledby": () =>
          hasLabel() && textId(given("aria-label")) === undefined ? labelId() : undefined,
      },
    }),
    { root: { slot: "root", ours: ["aria-labelledby", "data-slot"], sdkStyle: () => ({}) } },
  );
  const bar = part("bar");
  return (
    <div {...root}>
      <Show when={hasLabel()}>
        <div {...part("label")} id={labelId()}>
          {label()}
        </div>
      </Show>
      <Show when={props.withValue}>
        <div {...part("value")} aria-hidden="true">
          {text()}
        </div>
      </Show>
      <div {...part("track")}>
        <div {...bar} />
      </div>
    </div>
  );
}

Meter.classes = {
  root: stableClass("Meter", "root"),
  label: stableClass("Meter", "label"),
  value: stableClass("Meter", "value"),
  track: stableClass("Meter", "track"),
  bar: stableClass("Meter", "bar"),
};
Meter.extend = extend<MeterProps>;
Meter.withProps = withProps(Meter);
