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
import type { YearsListSettings } from "#/src/internal-shared-settings.ts";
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

export type YearsListProps = ElementProps<
  "table",
  typeof styles,
  DateListSettings &
    YearsListSettings & {
      /** A day of the ten years to show, written `YYYY-MM-DD`: `2026-04-11` shows 2020 to 2029. */
      decade: DateStringValue;
    }
>;

const defaults = defaultsOf<YearsListProps>("YearsList")({
  yearsListFormat: defaultLabelFormats.yearControl,
  withCellSpacing: true,
});

export function YearsList(rawProps: YearsListProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("YearsList", styles, props, {
    keep: [...dateListSettings, "decade", "yearsListFormat", "getYearControlProps"],
    mod: () => [sizeMod(props.size), { fullWidth: props.fullWidth }],
    carried: useLevelCarrier()?.({
      root: "yearsList",
      row: "yearsListRow",
      cell: "yearsListCell",
      control: "yearsListControl",
    }),
  });
  return (
    <table {...root}>
      <DateListBody
        period="year"
        page={props.decade}
        format={props.yearsListFormat}
        controlProps={props.getYearControlProps}
        settings={props}
        part={part}
      />
    </table>
  );
}

YearsList.classes = {
  root: stableClass("YearsList", "root"),
  row: stableClass("YearsList", "row"),
  cell: stableClass("YearsList", "cell"),
  control: stableClass("YearsList", "control"),
};
YearsList.extend = extend<YearsListProps>;
YearsList.withProps = withProps(YearsList);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    YearsList: YearsListProps;
  }
}
