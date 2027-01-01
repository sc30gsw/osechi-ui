import * as stylex from "@stylexjs/stylex";
import { createMemo, For, Show, untrack } from "solid-js";
import { separatorOf } from "#/src/number-format.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  nextChange,
  type Roll,
  rollingSlots,
  shownNumber,
  shownText,
} from "#/src/rolling-number.ts";
import { rollingNumberLook } from "#/src/rolling-number-look.ts";
import { rollingNumberVariables } from "#/src/RollingNumber.variables.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const step = "1.125em";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const turn = stylex.keyframes({
  from: { transform: `translateY(calc(var(--rn-roll-from) * ${step}))` },
  to: { transform: `translateY(calc(var(--rn-roll-to) * ${step}))` },
});

const own = stylex.create({
  root: {
    display: "inline-block",
    fontVariantNumeric: { default: null, "[data-tabular-numbers]": "tabular-nums" },
    lineHeight: 1,
    position: "relative",
    whiteSpace: "nowrap",
  },
  inner: {},
  copyValue: {
    color: "transparent",
    display: "inline-block",
    forcedColorAdjust: "none",
    position: "relative",
    verticalAlign: "top",
    whiteSpace: "pre",
    width: 0,
    zIndex: 1,
  },
  digit: {
    transitionProperty: { default: "width, opacity", [reducedMotion]: "none" },
    width: { default: "1ch", "[data-empty]": 0 },
  },
  digitColumn: {
    animationDuration: "var(--rn-duration)",
    animationName: {
      default: null,
      "[data-direction]": { default: turn, [reducedMotion]: "none" },
    },
    animationTimingFunction: "var(--rn-timing-function)",
    display: "flex",
    justifyContent: "center",
    lineHeight: step,
    position: "relative",
    top: `calc(var(--rn-digit-offset) * ${step} - (${step} - 1em) / 2)`,
    whiteSpace: "pre",
  },
  char: {
    transitionProperty: { default: "opacity", [reducedMotion]: "none" },
    whiteSpace: "pre",
    width: { default: null, "[data-empty]": 0 },
  },
});

const styles = withSharedLook(rollingNumberLook, own);

export type RollingNumberProps = ElementProps<
  "span",
  typeof styles,
  {
    /** The number to show. A change rolls each digit that differs to its new place: up when the number moves away from zero, down when it moves toward it. `NaN` and an infinity show as 0. */
    value: number;
    /** The text before the number and its minus sign. */
    prefix?: string;
    /** The text after the number. */
    suffix?: string;
    /** The text between the whole part and the decimals. */
    decimalSeparator?: string;
    /** The text between groups of three digits. `true` writes `,`. */
    thousandSeparator?: string | boolean;
    /** The most digits after the decimal separator. Longer decimals are rounded to it, a half away from zero. */
    decimalScale?: number;
    /** Fills the decimals with zeros up to `decimalScale`, and does nothing without it. */
    fixedDecimalScale?: boolean;
    /** Milliseconds a change takes. It shows at once at 0, and under `prefers-reduced-motion: reduce`. */
    animationDuration?: number;
    /** The CSS easing function of a change. */
    timingFunction?: string;
    /** Gives every digit the same width where the font can. */
    tabularNumbers?: boolean;
    /** Makes the root a `status` that a screen reader reads again after each change. Without it the root is an `img` named by the number, and a change is not read out. */
    withLiveRegion?: boolean;
    /** Not accepted: the text comes from `value`. */
    children?: never;
  }
>;

const defaults = defaultsOf<RollingNumberProps>(rollingNumberVariables)({
  animationDuration: 600,
  decimalSeparator: ".",
  fixedDecimalScale: false,
  prefix: "",
  suffix: "",
  tabularNumbers: true,
  thousandSeparator: false,
  timingFunction: "ease",
  withLiveRegion: false,
});

const strip = Array.from({ length: 20 }, (_, cell) => cell % 10).join("\n");

const columnAt = (digit: string, { from, to }: Roll) => ({
  "data-direction": from === to ? undefined : from > to ? "up" : "down",
  style: {
    "--rn-digit-offset": -Number(digit),
    "--rn-roll-from": from,
    "--rn-roll-to": to,
  },
});

const rootVariables = rootVariablesOf(rollingNumberVariables, defaults, {
  variables: {
    "rn-duration": ({ animationDuration }) => `${animationDuration}ms`,
    "rn-timing-function": "timingFunction",
  },
});

export function RollingNumber(rawProps: RollingNumberProps) {
  const props = withDefaults(defaults, rawProps);
  const change = createMemo<ReturnType<typeof nextChange>>((last) =>
    nextChange(last, shownNumber(props.value)),
  );
  const slots = createMemo(() =>
    rollingSlots(change(), {
      decimalScale: props.decimalScale,
      decimalSeparator: props.decimalSeparator,
      fixedDecimalScale: props.fixedDecimalScale,
      prefix: props.prefix,
      suffix: props.suffix,
      thousandSeparator: separatorOf(props.thousandSeparator),
    }),
  );
  const text = () => shownText(slots());
  const { root, part } = createParts(rollingNumberVariables, styles, props, {
    keep: [
      "animationDuration",
      "children",
      "decimalScale",
      "decimalSeparator",
      "fixedDecimalScale",
      "prefix",
      "suffix",
      "tabularNumbers",
      "thousandSeparator",
      "value",
      "withLiveRegion",
    ],
    ...rootVariables,
    mod: () => ({ "tabular-numbers": props.tabularNumbers }),
    own: {
      get role() {
        return props.withLiveRegion ? "status" : "img";
      },
      get "aria-label"() {
        return props.withLiveRegion ? undefined : text();
      },
    },
  });
  return (
    <span {...root}>
      <span dir="ltr" {...part("inner")}>
        <span {...part("copyValue")} aria-hidden={props.withLiveRegion ? undefined : "true"}>
          {text()}
        </span>
        <For each={slots()} keyed={(slot) => slot.key}>
          {(slot) => (
            <Show
              when={slot().roll}
              fallback={
                <span {...part("char")} data-empty={slot().leaves} aria-hidden="true">
                  {slot().text}
                </span>
              }
            >
              {(roll) => (
                <span {...part("digit")} data-empty={slot().leaves} aria-hidden="true">
                  <Show when={slot().text} keyed>
                    {(shown, column = columnAt(shown, untrack(roll))) => (
                      <span {...part("digitColumn", () => column)}>{strip}</span>
                    )}
                  </Show>
                </span>
              )}
            </Show>
          )}
        </For>
      </span>
    </span>
  );
}

RollingNumber.classes = {
  root: stableClass("RollingNumber", "root"),
  inner: stableClass("RollingNumber", "inner"),
  copyValue: stableClass("RollingNumber", "copyValue"),
  digit: stableClass("RollingNumber", "digit"),
  digitColumn: stableClass("RollingNumber", "digitColumn"),
  char: stableClass("RollingNumber", "char"),
};
RollingNumber.varsResolver = varsResolverOf(rollingNumberVariables, defaults, rootVariables);
RollingNumber.extend = extend<RollingNumberProps>;
RollingNumber.withProps = withProps(RollingNumber);
