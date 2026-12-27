import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  pickProps,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { type DateListLevelSettings, groupListSettings } from "#/src/internal-date-list.tsx";
import {
  type HeaderPart,
  type MonthsListPart,
  useLevelCarrier,
} from "#/src/internal-carrier-contexts.tsx";
import {
  type LevelGroupSettings,
  LevelPages,
  listKeys,
  pagesSettings,
} from "#/src/internal-level-group.tsx";
import { groupHeaderSettings, levelUpSettings } from "#/src/internal-level-header.tsx";
import type {
  CalendarHeaderLevelSettings,
  MonthsListSettings,
} from "#/src/internal-shared-settings.ts";
import { LevelsGroup } from "#/src/LevelsGroup.tsx";
import { YearLevel, type YearLevelProps } from "#/src/YearLevel.tsx";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

const levelSettings = [
  ...groupHeaderSettings,
  ...levelUpSettings,
  ...groupListSettings,
  "monthsListFormat",
  "getMonthControlProps",
  "yearLabelFormat",
] as const satisfies readonly (keyof YearLevelProps)[];

export type YearLevelGroupProps = ElementProps<
  "div",
  typeof styles,
  LevelGroupSettings &
    CalendarHeaderLevelSettings &
    DateListLevelSettings &
    MonthsListSettings & {
      /** Any day of the first year shown, written `YYYY-MM-DD`. */
      year: DateStringValue;
      /** Writes the label of each year: format tokens, or a function that gets a day of the year as `YYYY-MM-DD`. */
      yearLabelFormat?: YearLevelProps["yearLabelFormat"];
    },
  HeaderPart | MonthsListPart
>;

const defaults = defaultsOf<YearLevelGroupProps>("YearLevelGroup")({ numberOfColumns: 1 });

export function YearLevelGroup(rawProps: YearLevelGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const carried = useLevelCarrier();
  const keys = listKeys({
    period: "month",
    limits: () => ({ minDate: props.minDate, maxDate: props.maxDate }),
    controlProps: () => props.getMonthControlProps,
  });
  const { root } = createParts("YearLevelGroup", styles, props, {
    keep: [...levelSettings, ...pagesSettings, "year"],
    wraps: [],
    carried: carried?.({ root: "levelsGroup" }),
  });
  const settings = pickProps(props, levelSettings);
  return (
    <LevelsGroup {...root} size={props.size} fullWidth={props.fullWidth} unstyled={props.unstyled}>
      <LevelPages
        component="YearLevelGroup"
        level="year"
        date={props.year}
        settings={props}
        keys={keys}
      >
        {(page, shown) => <YearLevel {...settings} {...shown} year={page()} />}
      </LevelPages>
    </LevelsGroup>
  );
}

YearLevelGroup.classes = {
  root: stableClass("YearLevelGroup", "root"),
  calendarHeader: stableClass("YearLevelGroup", "calendarHeader"),
  calendarHeaderControl: stableClass("YearLevelGroup", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("YearLevelGroup", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("YearLevelGroup", "calendarHeaderLevel"),
  monthsList: stableClass("YearLevelGroup", "monthsList"),
  monthsListRow: stableClass("YearLevelGroup", "monthsListRow"),
  monthsListCell: stableClass("YearLevelGroup", "monthsListCell"),
  monthsListControl: stableClass("YearLevelGroup", "monthsListControl"),
};
YearLevelGroup.extend = extend<YearLevelGroupProps>;
YearLevelGroup.withProps = withProps(YearLevelGroup);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    YearLevelGroup: YearLevelGroupProps;
  }
}
