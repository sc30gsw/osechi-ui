import type { ComponentProps, JSX } from "@solidjs/web";
import { AccordionChevron } from "@osechi/core";
import {
  callHandler,
  createParts,
  createShownValue,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  sizeMod,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, createMemo, For, Show, untrack } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { isOutOfBounds } from "#/src/internal-bounds.ts";
import { dateLabel, defaultLabelFormats } from "#/src/internal-labels.ts";
import { pagesPerTurn, type Turn } from "#/src/internal-pages.ts";
import { addPeriods, isSamePeriod } from "#/src/internal-periods.ts";
import { createRedrawAfterHydration } from "#/src/internal-redraw.ts";
import { createToday, readToday } from "#/src/internal-today.ts";
import { miniCalendarVariables } from "#/src/MiniCalendar.variables.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateLabelFormat, DateStringValue, DateValue } from "#/src/types.ts";

const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    fontSize: "var(--mini-calendar-font-size)",
    width: "fit-content",
  },
  control: {
    "--mini-calendar-chevron-turn": {
      default: "90deg",
      '[data-direction="next"]': { default: "270deg", [onRightToLeft]: "90deg" },
      '[data-direction="previous"]': { default: "90deg", [onRightToLeft]: "270deg" },
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    alignSelf: "stretch",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      ":active:not(:disabled, [data-disabled])": tokens["--osechi-color-default"],
    },
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: primaryColors["9"],
    cursor: { default: "pointer", ":disabled": "not-allowed", "[data-disabled]": "not-allowed" },
    display: "flex",
    flexShrink: 0,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "inherit",
    justifyContent: "center",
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
    touchAction: "manipulation",
    transform: { default: null, ":active:not(:disabled, [data-disabled])": "scale(0.95)" },
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    width: "2em",
  },
  days: {
    display: "flex",
  },
  day: {
    "--mini-calendar-month-opacity": { default: 0.65, "[data-selected]": 1 },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not([data-selected]):not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      ":active:not([data-selected]):not(:disabled, [data-disabled])":
        tokens["--osechi-color-default"],
      "[data-selected]": {
        default: primaryColors["6"],
        ":hover:not(:disabled, [data-disabled])": {
          default: null,
          "@media (hover: hover)": primaryColors["7"],
        },
        ":active:not(:disabled, [data-disabled])": primaryColors["7"],
      },
    },
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: { default: tokens["--osechi-color-text"], "[data-selected]": primaryColors.contrast },
    cursor: { default: "pointer", ":disabled": "not-allowed", "[data-disabled]": "not-allowed" },
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "inherit",
    gap: "0.5em",
    lineHeight: 1,
    minWidth: "3em",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: "0.75em",
    textDecorationLine: {
      default: "none",
      ":disabled": "line-through",
      "[data-disabled]": "line-through",
    },
    touchAction: "manipulation",
    transform: { default: null, ":active:not(:disabled, [data-disabled])": "scale(0.95)" },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
  },
  dayMonth: {
    fontSize: "0.75em",
    fontWeight: 500,
    opacity: "var(--mini-calendar-month-opacity)",
  },
  dayNumber: {
    fontSize: "0.9em",
    fontWeight: 500,
  },
});

type DataAttributes = {
  readonly [Attribute in `data-${string}`]?: string | number | boolean | undefined;
};

type MiniCalendarControlProps = ComponentProps<"button"> & DataAttributes;

type MiniCalendarDayProps = Omit<ComponentProps<"button">, "children"> & DataAttributes;

export type MiniCalendarProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The first day shown. Giving it makes the calendar controlled: a turn then only calls `onDateChange`. Giving `undefined` again makes it uncontrolled, with the day it had before. */
    date?: DateValue;
    /** The first day shown at first while `date` is not given: without it `value`, and without that today, which the browser's clock and time zone decide after hydration. */
    defaultDate?: DateValue;
    /** Called when a turn asks for another first day, with that day as `YYYY-MM-DD`. */
    onDateChange?: (date: DateStringValue) => void;
    /** The selected day, `null` for none. The calendar keeps no selection of its own, so change this from `onChange`. */
    value?: DateValue;
    /** Called with the day that is pressed, as `YYYY-MM-DD`. */
    onChange?: (date: DateStringValue) => void;
    /** Disables the days before it, and the previous button once the day before the first one shown is one of them. */
    minDate?: DateValue;
    /** Disables the days after it, and the next button once the day after the last one shown is one of them. */
    maxDate?: DateValue;
    /** How many days are shown, and how many a turn moves by. */
    numberOfDays?: number;
    /** How the month over each day is written: format tokens, or a function that gets the day as `YYYY-MM-DD`. */
    monthLabelFormat?: DateLabelFormat<JSX.Element>;
    /** Names the button of a day, given as `YYYY-MM-DD`. A day it gives nothing or `""` for is named by its text and date, such as `Jan 1, 1 January 2025`, or by its date alone when `monthLabelFormat` gives an element. */
    getDayAriaLabel?: (date: DateStringValue) => string | undefined;
    /** Called when the next button is pressed, before `onDateChange`. */
    onNext?: () => void;
    /** Called when the previous button is pressed, before `onDateChange`. */
    onPrevious?: () => void;
    /** Gives props to the button of a day, over those the calendar gives it: a `disabled` wins over `minDate` and `maxDate` but keeps the dimmed look, and an `onClick` runs before `onChange`. */
    getDayProps?: (date: DateStringValue) => MiniCalendarDayProps | undefined;
    /** Font size of the calendar, with which its days and buttons grow. */
    size?: VariableProp<typeof miniCalendarVariables, "mini-calendar-font-size">;
    /** Props of the previous button, named `Previous` unless they give an `aria-label`. Their `children` replace the arrow, their `disabled` wins over `minDate`, and their `onClick` replaces the turn. */
    previousControlProps?: MiniCalendarControlProps;
    /** Props of the next button, named `Next` unless they give an `aria-label`. Their `children` replace the arrow, their `disabled` wins over `maxDate`, and their `onClick` replaces the turn. */
    nextControlProps?: MiniCalendarControlProps;
    /** The language of the months and of the names of the days, in place of that of the `DatesProvider`: a BCP 47 language tag, such as `en` or `pt-BR`. */
    locale?: string;
    /** Not taken: the days are the content. */
    children?: never;
  }
>;

const defaults = defaultsOf<MiniCalendarProps>(miniCalendarVariables)({
  monthLabelFormat: "MMM",
  numberOfDays: 7,
  size: "sm",
});

const chevronStyles = {
  root: { transform: "rotate(var(--mini-calendar-chevron-turn))" },
} as const;

export function MiniCalendar(rawProps: MiniCalendarProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const dates = useDatesContext();
  const { root, part } = createParts(miniCalendarVariables, styles, props, {
    keep: [
      "date",
      "defaultDate",
      "onDateChange",
      "value",
      "onChange",
      "minDate",
      "maxDate",
      "numberOfDays",
      "monthLabelFormat",
      "getDayAriaLabel",
      "onNext",
      "onPrevious",
      "getDayProps",
      "previousControlProps",
      "nextControlProps",
      "locale",
      "children",
    ],
    variables: { "mini-calendar-font-size": "size" },
    mod: () => sizeMod(props.size),
  });
  const startingDay = untrack(() => toDateString(props.value)) || readToday();
  const [heldDate, setDate] = createShownValue<DateStringValue | null>({
    value: () => toDateString(props.date),
    defaultValue: () => toDateString(props.defaultDate),
    finalValue: () => null,
    onChange: (date) => date !== null && props.onDateChange?.(date),
  });
  const firstDay = createMemo(() => heldDate() || startingDay);
  const dayAt = (index: number) => addPeriods(firstDay(), index, "day");
  const days = createMemo(() => Array.from({ length: props.numberOfDays }, (_, at) => dayAt(at)));
  const minDate = createMemo(() => toDateString(props.minDate));
  const maxDate = createMemo(() => toDateString(props.maxDate));
  const chosenDay = createMemo(() => toDateString(props.value));
  const isBeforeMinDate = (date: DateStringValue) =>
    isOutOfBounds(date, "day", { minDate: minDate() });
  const isAfterMaxDate = (date: DateStringValue) =>
    isOutOfBounds(date, "day", { maxDate: maxDate() });
  const isDisabled = (date: DateStringValue) => isBeforeMinDate(date) || isAfterMaxDate(date);
  const isSelected = (date: DateStringValue) => {
    const chosen = chosenDay();
    return !!chosen && isSamePeriod(date, chosen, "day");
  };
  const today = createToday(firstDay);
  const drawnDates = () => [firstDay(), chosenDay(), minDate(), maxDate()].join(" ");
  const { drawing, mark } = createRedrawAfterHydration(drawnDates);

  const previousProps = createMemo(() => props.previousControlProps);
  const nextProps = createMemo(() => props.nextControlProps);
  const previousContent = children(() => previousProps()?.children);
  const nextContent = children(() => nextProps()?.children);
  const turn = (
    direction: Turn,
    given: {
      name: string;
      props: () => MiniCalendarControlProps | undefined;
      content: () => JSX.Element;
      isDisabled: () => boolean;
      tell: () => void;
    },
  ) => (
    <button
      type="button"
      aria-label={given.name}
      data-direction={direction}
      data-disabled={given.isDisabled() ? "" : undefined}
      disabled={given.isDisabled()}
      onClick={() => {
        given.tell();
        setDate(dayAt(pagesPerTurn[direction] * props.numberOfDays));
      }}
      {...part("control", () => given.props())}
    >
      <Show
        when={rendersSomething(given.content())}
        fallback={<AccordionChevron size="1.2em" styles={chevronStyles} />}
      >
        {given.content()}
      </Show>
    </button>
  );

  const locale = () => dates.getLocale(props.locale);
  const createDay = (date: DateStringValue) => {
    const number = Number(date.slice(-2));
    const month = createMemo(() =>
      dateLabel(date, { format: props.monthLabelFormat, locale: locale() }),
    );
    const name = createMemo(() => {
      const given = dateLabel(date, {
        format: (day) => props.getDayAriaLabel?.(day),
        locale: locale(),
      });
      if (given) return given;
      const fullDate = dateLabel(date, { format: defaultLabelFormats.dayName, locale: locale() });
      const label = month();
      return typeof label === "string" ? `${label} ${number}, ${fullDate}` : fullDate;
    });
    return { given: createMemo(() => props.getDayProps?.(date)), month, name, number };
  };
  const drawDay = (date: DateStringValue, day: ReturnType<typeof createDay>) => (
    <button
      type="button"
      aria-label={day.name()}
      aria-current={date === today() ? "date" : undefined}
      aria-pressed={isSelected(date) && !isDisabled(date) ? "true" : "false"}
      data-disabled={isDisabled(date) ? "" : undefined}
      data-selected={isSelected(date) ? "" : undefined}
      disabled={isDisabled(date)}
      {...part("day", () => day.given())}
      onClick={(event) => {
        callHandler(day.given()?.onClick, event);
        props.onChange?.(date);
      }}
    >
      <span {...part("dayMonth")}>{day.month()}</span>{" "}
      <span {...part("dayNumber")}>{day.number}</span>
    </button>
  );

  return (
    <div {...root}>
      <Show when={drawing()} keyed>
        {turn("previous", {
          name: "Previous",
          props: previousProps,
          content: previousContent,
          isDisabled: () => isBeforeMinDate(dayAt(-1)),
          tell: () => props.onPrevious?.(),
        })}
        <div data-drawn-dates={drawnDates()} ref={mark} {...part("days")}>
          <For each={days()}>{(date) => drawDay(date, createDay(date))}</For>
        </div>
        {turn("next", {
          name: "Next",
          props: nextProps,
          content: nextContent,
          isDisabled: () => isAfterMaxDate(dayAt(props.numberOfDays)),
          tell: () => props.onNext?.(),
        })}
      </Show>
    </div>
  );
}

MiniCalendar.classes = {
  root: stableClass("MiniCalendar", "root"),
  control: stableClass("MiniCalendar", "control"),
  days: stableClass("MiniCalendar", "days"),
  day: stableClass("MiniCalendar", "day"),
  dayMonth: stableClass("MiniCalendar", "dayMonth"),
  dayNumber: stableClass("MiniCalendar", "dayNumber"),
};
MiniCalendar.extend = extend<MiniCalendarProps>;
MiniCalendar.withProps = withProps(MiniCalendar);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MiniCalendar: MiniCalendarProps;
  }
}
