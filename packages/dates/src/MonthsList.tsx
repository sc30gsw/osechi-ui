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
import * as stylex from "@stylexjs/stylex";
import {
  DateListBody,
  type DateListSettings,
  dateListSettings,
} from "#/src/internal-date-list.tsx";
import { defaultLabelFormats } from "#/src/internal-labels.ts";
import { useLevelCarrier } from "#/src/internal-carrier-contexts.tsx";
import type { MonthsListSettings } from "#/src/internal-shared-settings.ts";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({
  root: {
    borderCollapse: "collapse",
    borderWidth: 0,
    width: { default: null, "[data-full-width]": "100%" },
  },
  row: {},
  cell: {
    padding: { default: 0, "[data-with-spacing]": "0.5px" },
  },
  control: {},
});

export type MonthsListProps = ElementProps<
  "table",
  typeof styles,
  DateListSettings &
    MonthsListSettings & {
      /** A day of the year to show, written `YYYY-MM-DD`. */
      year: DateStringValue;
    }
>;

const defaults = defaultsOf<MonthsListProps>("MonthsList")({
  monthsListFormat: defaultLabelFormats.monthControl,
  withCellSpacing: true,
});

export function MonthsList(rawProps: MonthsListProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("MonthsList", styles, props, {
    keep: [...dateListSettings, "year", "monthsListFormat", "getMonthControlProps"],
    mod: () => [sizeMod(props.size), { fullWidth: props.fullWidth }],
    carried: useLevelCarrier()?.({
      root: "monthsList",
      row: "monthsListRow",
      cell: "monthsListCell",
      control: "monthsListControl",
    }),
  });
  return (
    <table {...root}>
      <DateListBody
        period="month"
        page={props.year}
        format={props.monthsListFormat}
        controlProps={props.getMonthControlProps}
        settings={props}
        part={part}
      />
    </table>
  );
}

MonthsList.classes = {
  root: stableClass("MonthsList", "root"),
  row: stableClass("MonthsList", "row"),
  cell: stableClass("MonthsList", "cell"),
  control: stableClass("MonthsList", "control"),
};
MonthsList.extend = extend<MonthsListProps>;
MonthsList.withProps = withProps(MonthsList);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MonthsList: MonthsListProps;
  }
}
