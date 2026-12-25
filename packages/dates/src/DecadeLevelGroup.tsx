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
  type YearsListPart,
  useLevelCarrier,
} from "#/src/internal-carrier-contexts.tsx";
import {
  type LevelGroupSettings,
  LevelPages,
  listKeys,
  pagesSettings,
} from "#/src/internal-level-group.tsx";
import { groupHeaderSettings } from "#/src/internal-level-header.tsx";
import type { YearsListSettings } from "#/src/internal-shared-settings.ts";
import { LevelsGroup } from "#/src/LevelsGroup.tsx";
import { DecadeLevel, type DecadeLevelProps } from "#/src/DecadeLevel.tsx";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

const levelSettings = [
  ...groupHeaderSettings,
  ...groupListSettings,
  "yearsListFormat",
  "getYearControlProps",
  "decadeLabelFormat",
] as const satisfies readonly (keyof DecadeLevelProps)[];

export type DecadeLevelGroupProps = ElementProps<
  "div",
  typeof styles,
  LevelGroupSettings &
    DateListLevelSettings &
    YearsListSettings & {
      /** A day of the first ten years to show, written `YYYY-MM-DD`: `2026-04-11` shows 2020 to 2029 first. */
      decade: DateStringValue;
      /** Writes the label of each ten years: format tokens for the first and the last year, or a function that gets the first day of each as `YYYY-MM-DD`. */
      decadeLabelFormat?: DecadeLevelProps["decadeLabelFormat"];
    },
  HeaderPart | YearsListPart
>;

const defaults = defaultsOf<DecadeLevelGroupProps>("DecadeLevelGroup")({ numberOfColumns: 1 });

export function DecadeLevelGroup(rawProps: DecadeLevelGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const carried = useLevelCarrier();
  const keys = listKeys({
    period: "year",
    limits: () => ({ minDate: props.minDate, maxDate: props.maxDate }),
    controlProps: () => props.getYearControlProps,
  });
  const { root } = createParts("DecadeLevelGroup", styles, props, {
    keep: [...levelSettings, ...pagesSettings, "decade"],
    wraps: [],
    carried: carried?.({ root: "levelsGroup" }),
  });
  const settings = pickProps(props, levelSettings);
  return (
    <LevelsGroup {...root} size={props.size} fullWidth={props.fullWidth} unstyled={props.unstyled}>
      <LevelPages
        component="DecadeLevelGroup"
        level="decade"
        date={props.decade}
        settings={props}
        keys={keys}
      >
        {(page, shown) => <DecadeLevel {...settings} {...shown} decade={page()} />}
      </LevelPages>
    </LevelsGroup>
  );
}

DecadeLevelGroup.classes = {
  root: stableClass("DecadeLevelGroup", "root"),
  calendarHeader: stableClass("DecadeLevelGroup", "calendarHeader"),
  calendarHeaderControl: stableClass("DecadeLevelGroup", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("DecadeLevelGroup", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("DecadeLevelGroup", "calendarHeaderLevel"),
  yearsList: stableClass("DecadeLevelGroup", "yearsList"),
  yearsListRow: stableClass("DecadeLevelGroup", "yearsListRow"),
  yearsListCell: stableClass("DecadeLevelGroup", "yearsListCell"),
  yearsListControl: stableClass("DecadeLevelGroup", "yearsListControl"),
};
DecadeLevelGroup.extend = extend<DecadeLevelGroupProps>;
DecadeLevelGroup.withProps = withProps(DecadeLevelGroup);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DecadeLevelGroup: DecadeLevelGroupProps;
  }
}
