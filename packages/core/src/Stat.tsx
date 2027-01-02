import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, Match, Show, Switch } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { NumberFormatter } from "#/src/NumberFormatter.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type WithDefaults,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { RollingNumber } from "#/src/RollingNumber.tsx";
import { Skeleton } from "#/src/Skeleton.tsx";
import { statClasses } from "#/src/stat-classes.ts";
import { StatContext, type StatPart } from "#/src/stat-context.ts";
import type { StatDiffLabels, StatDirection } from "#/src/stat-diff-text.ts";
import { statLengths, type StatSize } from "#/src/stat-size.ts";
import { statVariables } from "#/src/Stat.variables.ts";
import { StatCountdown } from "#/src/StatCountdown.tsx";
import { StatDiff } from "#/src/StatDiff.tsx";
import { StatIcon } from "#/src/StatIcon.tsx";
import { StatLabel } from "#/src/StatLabel.tsx";
import { StatValue } from "#/src/StatValue.tsx";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    gap: "var(--stat-gap)",
  },
  body: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
    minWidth: 0,
  },
});

export type StatProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What the number is, above it. */
    label?: JSX.Element;
    /** The number. A text of digits is written as a number too, and any other text, such as `N/A`, as it is. `NaN` and an infinity show no number, unless a `formatter` writes them. */
    value?: number | string;
    /** Stands before the value, smaller and fainter, such as a currency. */
    prefix?: JSX.Element;
    /** Stands after the value, smaller and fainter, such as a unit. */
    suffix?: JSX.Element;
    /** The most digits after the decimal separator. Longer decimals are rounded to it, a half away from zero. */
    decimalScale?: number;
    /** Fills the decimals with zeros up to `decimalScale`, and does nothing without it. */
    fixedDecimalScale?: boolean;
    /** The text between the whole part and the decimals. */
    decimalSeparator?: string;
    /** The text between groups of digits. `true` writes `,`. `false`, an empty text or the same text as `decimalSeparator` makes no groups. */
    thousandSeparator?: string | boolean;
    /** Writes the value itself. The separators, the decimals and `animate` do nothing beside it. */
    formatter?: (value: number | string) => JSX.Element;
    /** The change since before, under the value: a percentage that points up above zero and down below it. */
    diff?: number;
    /** Which way is good, and green; the other is red. `none` keeps both grey. That of the theme for `Stat.Diff` unless given, then `up`. */
    positiveDirection?: StatDirection;
    /** Writes the change in place of a signed percentage with one decimal at most, such as `+12.4%`. */
    diffFormatter?: (diff: number) => JSX.Element;
    /** The words a screen reader reads after the change, to translate them. */
    diffLabels?: StatDiffLabels;
    /** Shows the arrow beside the change. */
    withDiffIcon?: boolean;
    /** Rolls the digits of a `value` given as a number to its new value, as `RollingNumber` does. A text does not roll. */
    animate?: boolean;
    /** Milliseconds a change takes with `animate`, 600 unless given. */
    animationDuration?: number;
    /** Covers the value with a placeholder, hides the change and makes the root `aria-busy`. */
    loading?: boolean;
    /** The colour of the value. */
    color?: OsechiColor;
    /** Stands before the label and the value. */
    icon?: JSX.Element;
    /** `xs` to `xl` sets the size of the texts, the icon and the space beside it, `md` when unset; a number of pixels or any CSS length sets them all to that length. */
    size?: StatSize;
    /** A layout of your own, made of `Stat.Icon`, `Stat.Label`, `Stat.Value` and `Stat.Diff`, in place of what the other props show. Each `Stat.Icon` directly in it goes before the rest, wherever it stands. */
    children?: JSX.Element;
  },
  StatPart
>;

type WrittenNumber = Pick<
  StatProps,
  "decimalScale" | "fixedDecimalScale" | "decimalSeparator" | "thousandSeparator"
>;

const defaults = defaultsOf<StatProps>(statVariables)({
  animate: false,
  loading: false,
  size: "md",
  withDiffIcon: true,
});

const numericText = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)\s*$/;

type Readout = "placeholder" | "formatted" | "rolling" | "number" | "text";

type StatGiven = WithDefaults<StatProps, typeof defaults>;

function readoutOf({ animate, formatter, loading, value }: StatGiven): Readout | undefined {
  if (loading) return "placeholder";
  if (value === undefined) return undefined;
  if (formatter !== undefined) return "formatted";
  if (typeof value === "string") return numericText.test(value) ? "number" : "text";
  if (!Number.isFinite(value)) return "text";
  return animate ? "rolling" : "number";
}

function StatReadout(props: { readout: Readout; stat: StatGiven }) {
  const number = (): WrittenNumber => ({
    decimalScale: props.stat.decimalScale,
    fixedDecimalScale: props.stat.fixedDecimalScale,
    decimalSeparator: props.stat.decimalSeparator,
    thousandSeparator: props.stat.thousandSeparator,
  });
  return (
    <Switch>
      <Match when={props.readout === "placeholder"}>
        <Skeleton width="3.5em" flex="none">
          <span aria-hidden="true">0000</span>
        </Skeleton>
      </Match>
      <Match when={props.readout === "formatted"}>
        {props.stat.value !== undefined && props.stat.formatter?.(props.stat.value)}
      </Match>
      <Match when={props.readout === "rolling"}>
        <RollingNumber
          {...number()}
          value={Number(props.stat.value)}
          animationDuration={props.stat.animationDuration}
        />
      </Match>
      <Match when={props.readout === "number"}>
        <NumberFormatter {...number()} value={props.stat.value} />
      </Match>
      <Match when={props.readout === "text" && typeof props.stat.value === "string"}>
        {props.stat.value}
      </Match>
    </Switch>
  );
}

function StatShown(props: { stat: StatGiven }) {
  const label = children(() => props.stat.label);
  const readout = createMemo(() => readoutOf(props.stat));
  const diff = () => {
    const given = props.stat.diff;
    if (props.stat.loading || given === undefined || !Number.isFinite(given)) return undefined;
    return { value: given };
  };
  return (
    <>
      <Show when={rendersSomething(label())}>
        <StatLabel>{label()}</StatLabel>
      </Show>
      <Show when={readout()}>
        {(shown) => (
          <StatValue prefix={props.stat.prefix} suffix={props.stat.suffix} c={props.stat.color}>
            <StatReadout readout={shown()} stat={props.stat} />
          </StatValue>
        )}
      </Show>
      <Show when={diff()}>
        {(shown) => (
          <StatDiff
            value={shown().value}
            formatter={props.stat.diffFormatter}
            withIcon={props.stat.withDiffIcon}
            labels={props.stat.diffLabels}
          />
        )}
      </Show>
    </>
  );
}

function StatLayout(props: {
  stat: StatGiven;
  isIcon: (child: unknown) => boolean;
  children: (rest: JSX.Element) => JSX.Element;
}) {
  const layout = children(() => props.stat.children);
  const icon = children(() => props.stat.icon);
  return (
    <Show
      when={rendersSomething(layout())}
      fallback={
        <>
          <Show when={rendersSomething(icon())}>
            <StatIcon>{icon()}</StatIcon>
          </Show>
          {props.children(<StatShown stat={props.stat} />)}
        </>
      }
    >
      {layout.toArray().filter(props.isIcon)}
      {props.children(<>{layout.toArray().filter((child) => !props.isIcon(child))}</>)}
    </Show>
  );
}

const rootVariables = rootVariablesOf(statVariables, defaults, {
  variables: {
    "stat-gap": ({ size }) => statLengths(size).gap,
    "stat-value-fz": ({ size }) => statLengths(size).value,
    "stat-label-fz": ({ size }) => statLengths(size).label,
    "stat-diff-fz": ({ size }) => statLengths(size).label,
    "stat-icon-size": ({ size }) => statLengths(size).icon,
  },
});

export function Stat(rawProps: StatProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const icons = new WeakSet<object>();
  const { root, part } = createParts(statVariables, styles, props, {
    keep: [
      "animate",
      "animationDuration",
      "children",
      "color",
      "decimalScale",
      "decimalSeparator",
      "diff",
      "diffFormatter",
      "diffLabels",
      "fixedDecimalScale",
      "formatter",
      "icon",
      "label",
      "loading",
      "positiveDirection",
      "prefix",
      "size",
      "suffix",
      "thousandSeparator",
      "value",
      "withDiffIcon",
    ],
    ...rootVariables,
    mod: () => [sizeMod(props.size), { loading: props.loading }],
    fallback: { "aria-busy": () => (props.loading ? ("true" as const) : undefined) },
  });
  const context = {
    carried: carrierOf("Stat", props, theme, { passesUnstyled: true }),
    positiveDirection: () => props.positiveDirection,
    asIcon: (icon: JSX.Element) => {
      if (typeof icon === "object" && icon !== null) icons.add(icon);
      return icon;
    },
  };
  return (
    <div {...root}>
      <StatContext value={context}>
        <StatLayout
          stat={props}
          isIcon={(child) => typeof child === "object" && child !== null && icons.has(child)}
        >
          {(rest) => <div {...part("body")}>{rest}</div>}
        </StatLayout>
      </StatContext>
    </div>
  );
}

Stat.Label = StatLabel;
Stat.Value = StatValue;
Stat.Diff = StatDiff;
Stat.Icon = StatIcon;
Stat.Countdown = StatCountdown;
Stat.classes = statClasses;
Stat.varsResolver = varsResolverOf(statVariables, defaults, rootVariables);
Stat.extend = extend<StatProps>;
Stat.withProps = withProps(Stat);
