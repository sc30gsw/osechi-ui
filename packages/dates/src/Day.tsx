import { dynamic, type JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  isNamedSize,
  sizeMod,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { shrinks, statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import { dayVariables } from "#/src/Day.variables.ts";
import { useMonthCarrier } from "#/src/internal-carrier-contexts.tsx";
import { rangeColors } from "#/src/internal-range.stylex.ts";
import { rangeMarks } from "#/src/internal-range-marks.ts";
import { createToday } from "#/src/internal-today.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateStringValue } from "#/src/types.ts";

const cap = `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`;

const inRangeOnly = "[data-in-range]:not([data-selected], [data-in-week])";
const highlighted = "[data-highlight-today][data-today]:not([data-selected]):not([data-in-range])";
const plain = ":not([data-selected]):not([data-in-range]):not([data-highlight-today][data-today])";
const coloured =
  ":not([data-selected]):not([data-highlight-today][data-today]:not([data-in-range]))";

const startSquare = ":is([data-in-range], [data-last-in-range]):not([data-first-in-range])";
const endSquare = ":is([data-in-range], [data-first-in-range]):not([data-last-in-range])";

const styles = stylex.create({
  root: {
    "--day-size": {
      default: "2.25rem",
      '[data-size="xs"]': "1.875rem",
      '[data-size="sm"]': "2.25rem",
      '[data-size="md"]': "2.625rem",
      '[data-size="lg"]': "3rem",
      '[data-size="xl"]': "3.375rem",
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: { default: "none", "[data-static]": "auto" },
    alignItems: "center",
    appearance: "none",
    aspectRatio: { default: null, "[data-full-width]": "1" },
    backgroundColor: {
      default: "transparent",
      [highlighted]: {
        default: primaryColors["1"],
        ":hover:not(:disabled, [data-static], [data-disabled])": primaryColors["2"],
      },
      [inRangeOnly]: rangeColors.between,
      "[data-selected]": {
        default: primaryColors["6"],
        ":hover:not(:disabled, [data-static])": primaryColors["7"],
        "[data-week-hovered]": {
          default: null,
          "@media (hover: hover)": primaryColors["7"],
        },
      },
      [`${plain}:hover:not(:disabled, [data-static], [data-disabled])`]:
        tokens["--osechi-color-default"],
    },
    borderEndEndRadius: { default: cap, [endSquare]: "var(--day-end-end-corner, 0)" },
    borderEndStartRadius: { default: cap, [startSquare]: 0 },
    borderStartEndRadius: { default: cap, [endSquare]: "var(--day-start-end-corner, 0)" },
    borderStartStartRadius: { default: cap, [startSquare]: 0 },
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      [highlighted]: primaryColors["9"],
      [`[data-outside]${coloured}`]: tokens["--osechi-color-muted"],
      "[data-selected]": primaryColors.contrast,
      [`[data-weekend]${coloured}`]: {
        default: tokens["--osechi-color-red-9"],
        "[data-in-range]": tokens["--osechi-color-red-8"],
      },
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-static]": "default",
      "[data-disabled]": "not-allowed",
    },
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "calc(var(--day-size) * 7 / 18)",
    fontWeight: {
      default: tokens["--osechi-font-weight-medium"],
      "[data-outside]": tokens["--osechi-font-weight-regular"],
    },
    height: { default: "var(--day-size)", "[data-full-width]": "auto" },
    justifyContent: "center",
    lineHeight: 1,
    minHeight: { default: null, "[data-full-width]": "var(--day-size)" },
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    textDecorationLine: {
      default: "none",
      ":disabled": "line-through",
      "[data-disabled]": "line-through",
    },
    touchAction: "manipulation",
    transform: {
      default: null,
      ":active:not(:disabled, [data-static], [data-disabled])": shrinks.to95,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: { default: "none", "[data-static]": "auto" },
    width: { default: "var(--day-size)", "[data-full-width]": "100%" },
  },
});

export type DayProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The day, written `YYYY-MM-DD`. */
    date: DateStringValue;
    /** Renders a `<div>` in place of the `<button>`, for a day that is only shown. */
    static?: boolean;
    /** Width and height: `xs` to `xl`, a number of pixels or any CSS length. The text grows with it. */
    size?: VariableProp<
      typeof dayVariables,
      "day-size",
      "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
    >;
    /** Marks a day of the weekend. A day outside the month is not marked. */
    weekend?: boolean;
    /** Marks a day of the month before or after the one shown. */
    outside?: boolean;
    selected?: boolean;
    /** Takes the day off the page and out of its layout. */
    hidden?: boolean;
    /** Marks a day of a selected range. Its corners are square, except the start corners of `firstInRange` and the end corners of `lastInRange`. */
    inRange?: boolean;
    firstInRange?: boolean;
    lastInRange?: boolean;
    /** Replaces the day's number, which stays where this gives `null` or `undefined`. It is given the day as `YYYY-MM-DD`. `false` leaves the day empty. */
    renderDay?: (date: DateStringValue) => JSX.Element;
    /** Paints today, which the browser's clock and time zone decide after hydration and again at each midnight. */
    highlightToday?: boolean;
    /** Fills the width of the parent and is as tall as it is wide, but never lower than `size`. */
    fullWidth?: boolean;
    /** Also drops the marks of `weekend`, `outside`, `selected`, `inRange`, `firstInRange` and `lastInRange`. */
    disabled?: boolean;
    /** Not taken: `renderDay` gives the content. */
    children?: never;
  }
>;

const defaults = defaultsOf<DayProps>(dayVariables)({ size: "sm" });

const rootVariables = rootVariablesOf(dayVariables, defaults, {
  variables: { "day-size": (props) => (isNamedSize(props.size) ? undefined : props.size) },
});

export function Day(rawProps: DayProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const date = createMemo(() => toDateString(props.date));
  const today = createToday(date);
  const isToday = () => today() === date();
  const enabled = (given: boolean | undefined) => Boolean(given) && !props.disabled;
  const { root } = createParts(dayVariables, styles, props, {
    keep: [
      "date",
      "size",
      "static",
      "weekend",
      "outside",
      "selected",
      "hidden",
      "inRange",
      "firstInRange",
      "lastInRange",
      "renderDay",
      "highlightToday",
      "fullWidth",
      "disabled",
      "children",
    ],
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      {
        today: isToday(),
        hidden: props.hidden,
        highlightToday: props.highlightToday,
        disabled: props.disabled,
        weekend: enabled(props.weekend) && !props.outside,
        outside: enabled(props.outside),
        ...rangeMarks(props),
        static: props.static,
        fullWidth: props.fullWidth,
      },
    ],
    carried: useMonthCarrier()?.({ root: "day" }),
    hiddenByStyle: () => Boolean(props.hidden),
    isPressable: () =>
      !props.disabled && !props.static && (props["data-disabled"] ?? false) === false,
    fallback: {
      type: () => (props.static ? undefined : "button"),
      "aria-current": () => (isToday() ? "date" : undefined),
      "aria-pressed": () =>
        props.static ? undefined : rangeMarks(props).selected ? "true" : "false",
    },
  });
  const given = createMemo(() => props.date);
  const renderDay = createMemo(() => props.renderDay);
  const Root = dynamic(() => (props.static ? "div" : "button"));
  return (
    <Root {...root} disabled={!props.static && props.disabled}>
      {renderDay()?.(given()) ?? Number(date().slice(-2))}
    </Root>
  );
}

Day.classes = { root: stableClass("Day", "root") };
Day.varsResolver = varsResolverOf(dayVariables, defaults, rootVariables);
Day.extend = extend<DayProps>;
Day.withProps = withProps(Day);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Day: DayProps;
  }
}
