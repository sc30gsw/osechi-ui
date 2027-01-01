import type { JSX } from "@solidjs/web";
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
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { For, Show } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { weekdayLabels } from "#/src/internal-labels.ts";
import { useMonthCarrier } from "#/src/internal-carrier-contexts.tsx";
import type { DateLabelFormat, DayOfWeek } from "#/src/types.ts";
import { weekdaysRowVariables } from "#/src/WeekdaysRow.variables.ts";

const styles = stylex.create({
  root: {
    "--wr-fz": {
      default: "0.75rem",
      '[data-size="xs"]': "0.625rem",
      '[data-size="sm"]': "0.75rem",
      '[data-size="md"]': "0.875rem",
      '[data-size="lg"]': "1rem",
      '[data-size="xl"]': "1.125rem",
    },
    "--wr-spacing": {
      default: "1rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="sm"]': "1rem",
      '[data-size="md"]': "1.25rem",
      '[data-size="lg"]': "1.5rem",
      '[data-size="xl"]': "1.75rem",
    },
  },
  weekday: {
    boxSizing: "border-box",
    color: tokens["--osechi-color-muted"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--wr-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: "calc(4 / 3)",
    minWidth: 0,
    overflow: "hidden",
    paddingBlockEnd: "calc(var(--wr-spacing) / 2)",
    paddingBlockStart: 0,
    paddingInline: 0,
    textOverflow: "ellipsis",
    textTransform: "capitalize",
    whiteSpace: "nowrap",
  },
});

export type WeekdaysRowProps = ElementProps<
  "tr",
  typeof styles,
  {
    /** The text and the space below it: `xs` to `xl`, or a number of pixels or any CSS length for both, half of it for the space. */
    size?: VariableProp<
      typeof weekdaysRowVariables,
      "wr-fz",
      "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
    >;
    /** A BCP 47 language tag, over the `locale` of `DatesProvider`. */
    locale?: string;
    /** The first day of the row, over the one of `DatesProvider`. */
    firstDayOfWeek?: DayOfWeek;
    /** How each name is written, `"dd"` when none is given. A function gets a date of that weekday as `YYYY-MM-DD`, never one of the current week. */
    weekdayFormat?: DateLabelFormat<JSX.Element>;
    /** Renders each cell as this element. */
    cellComponent?: "td" | "th";
    /** Puts a cell with `#` before the names, above a column of week numbers. */
    withWeekNumbers?: boolean;
    /** Not taken: the names are the content. */
    children?: never;
  }
>;

const defaults = defaultsOf<WeekdaysRowProps>(weekdaysRowVariables)({
  cellComponent: "th",
  size: "sm",
});

const length = ({ size }: Pick<WeekdaysRowProps, "size">) => (isNamedSize(size) ? undefined : size);

const rootVariables = rootVariablesOf(weekdaysRowVariables, defaults, {
  variables: { "wr-fz": length, "wr-spacing": length },
});

export function WeekdaysRow(rawProps: WeekdaysRowProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const dates = useDatesContext();
  const { root, part } = createParts(weekdaysRowVariables, styles, props, {
    keep: [
      "size",
      "locale",
      "firstDayOfWeek",
      "weekdayFormat",
      "cellComponent",
      "withWeekNumbers",
      "children",
    ],
    ...rootVariables,
    mod: () => sizeMod(props.size),
    carried: useMonthCarrier()?.({ root: "weekdaysRow", weekday: "weekday" }),
  });
  const weekdays = () =>
    weekdayLabels({
      locale: dates.getLocale(props.locale),
      firstDayOfWeek: dates.getFirstDayOfWeek(props.firstDayOfWeek),
      format: props.weekdayFormat,
    });
  const cell = (content: () => JSX.Element) => (
    <Show
      when={props.cellComponent === "td"}
      fallback={
        <th scope="col" {...part("weekday")}>
          {content()}
        </th>
      }
    >
      <td {...part("weekday")}>{content()}</td>
    </Show>
  );
  return (
    <tr {...root}>
      <Show when={props.withWeekNumbers}>{cell(() => "#")}</Show>
      <For each={weekdays()} keyed={false}>
        {(weekday) => cell(weekday)}
      </For>
    </tr>
  );
}

WeekdaysRow.classes = {
  root: stableClass("WeekdaysRow", "root"),
  weekday: stableClass("WeekdaysRow", "weekday"),
};
WeekdaysRow.varsResolver = varsResolverOf(weekdaysRowVariables, defaults, rootVariables);
WeekdaysRow.extend = extend<WeekdaysRowProps>;
WeekdaysRow.withProps = withProps(WeekdaysRow);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    WeekdaysRow: WeekdaysRowProps;
  }
}
