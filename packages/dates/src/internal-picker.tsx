import type { ComponentProps, JSX } from "@solidjs/web";
import { callHandler, isNamedSize, pickProps } from "@osechi/core/authoring";
import { omit, Show, untrack } from "solid-js";
import { Calendar } from "#/src/Calendar.tsx";
import {
  calendarSettings,
  type CalendarSettings,
  createOwnCalendar,
} from "#/src/internal-calendar-settings.ts";
import type { StyledPart } from "#/src/internal-date-list.tsx";
import { DayPickerContext } from "#/src/internal-day-picker.tsx";
import type { QuartersListPart } from "#/src/internal-carrier-contexts.tsx";
import { getQuarterStart } from "#/src/get-quarter-start.ts";
import {
  ListOfAYearContext,
  type ListPartRole,
  type ShownList,
} from "#/src/internal-shown-list.tsx";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { PickerPresets } from "#/src/internal-picker-presets.tsx";
import { createPickerSelection } from "#/src/internal-picker-selection.ts";
import {
  type PickerPresetPart,
  pickerSettings,
  type PickerSettings,
  quarterSettings,
  type QuartersSettings,
} from "#/src/internal-picker-settings.ts";
import type { CalendarLevel, DatePickerType, DateStringValue } from "#/src/types.ts";

type PickedPeriod = "day" | "month" | "quarter" | "year";

export type SettingsOfAPicker = CalendarSettings &
  PickerSettings<DatePickerType> &
  Pick<QuartersSettings, (typeof quarterSettings)[number]> & { readonly type: DatePickerType };

export type SettingsOfAQuarterPicker = SettingsOfAPicker &
  Required<Pick<QuartersSettings, "quartersListFormat">>;

type DrawnPicker<Period extends PickedPeriod, Part extends string = never> = {
  root: Omit<ComponentProps<"div">, "children">;
  settings: SettingsOfAPicker;
  period: Period;
  parts: (name: "root" | PickerPresetPart | Part) => StyledPart;
};

type PickerOfQuarters = DrawnPicker<"quarter", QuartersListPart> & {
  settings: SettingsOfAQuarterPicker;
};

type PickerRootProps = DrawnPicker<Exclude<PickedPeriod, "quarter">> | PickerOfQuarters;

const lowestLevels = {
  day: "month",
  month: "year",
  quarter: "year",
  year: "decade",
} as const satisfies Record<PickedPeriod, CalendarLevel>;

const quarterListParts = {
  table: "quartersList",
  row: "quartersListRow",
  cell: "quartersListCell",
  control: "quartersListControl",
} as const satisfies Record<ListPartRole, QuartersListPart>;

const settingsAndChildren = [
  ...calendarSettings,
  ...pickerSettings,
  ...quarterSettings,
  "children",
] as const;

type KeptByAPicker = (typeof settingsAndChildren)[number];

export function keptOffThePicker<Props extends object>(): readonly Extract<
  keyof Props,
  KeptByAPicker
>[] {
  return settingsAndChildren as readonly KeptByAPicker[] as readonly Extract<
    keyof Props,
    KeptByAPicker
  >[];
}

export const wrappedByAPicker = Object.keys(Calendar.classes);

export const presetSizeOf = (props: {
  readonly presets?: object;
  readonly size?: CalendarSettings["size"];
}) => (props.presets && !isNamedSize(props.size) ? props.size : undefined);

function listOfQuarters(
  props: PickerOfQuarters,
  selection: ReturnType<typeof createPickerSelection>,
): ShownList {
  return {
    period: "quarter",
    get format() {
      return props.settings.quartersListFormat;
    },
    controlProps: (date) => ({
      ...selection.marksOf(date),
      ...props.settings.getQuarterControlProps?.(date),
    }),
    part: (role) => props.parts(quarterListParts[role]),
    pick: (date) => {
      selection.pick(date);
      props.settings.onQuarterSelect?.(date);
    },
    point: (event, date) => {
      selection.hover(date);
      props.settings.onQuarterMouseEnter?.(event, date);
    },
  };
}

export function PickerRoot(props: PickerRootProps): JSX.Element {
  const period = untrack(() => props.period);
  const own = createOwnCalendar(props.settings);
  const controller = () => props.settings.controller ?? own;
  const selection = createPickerSelection(
    props.settings,
    period,
    period === "quarter" ? getQuarterStart : undefined,
  );
  const lowestLevel = lowestLevels[period];
  const marksOf = (date: DateStringValue, listed: PickedPeriod) => {
    if (period === listed) return selection.marksOf(date);
    const only = selection.single();
    return { selected: only !== null && isSamePeriod(date, only, listed) };
  };
  const quarters = untrack(() =>
    props.period === "quarter" ? listOfQuarters(props, selection) : null,
  );
  const drawCalendar = (given: object) => (
    <Calendar
      {...given}
      {...pickProps(props.settings, calendarSettings)}
      controller={controller()}
      enableKeyboardNavigation={
        period === "quarter" ? false : props.settings.enableKeyboardNavigation
      }
      minLevel={period === "day" ? props.settings.minLevel : lowestLevel}
      hideOutsideDates={
        props.settings.hideOutsideDates ??
        (props.settings.numberOfColumns !== undefined && props.settings.numberOfColumns !== 1)
      }
      getDayProps={(date) => ({ ...marksOf(date, "day"), ...props.settings.getDayProps?.(date) })}
      getMonthControlProps={(date) => ({
        ...marksOf(date, "month"),
        ...props.settings.getMonthControlProps?.(date),
      })}
      getYearControlProps={(date) => ({
        ...marksOf(date, "year"),
        ...props.settings.getYearControlProps?.(date),
      })}
      onMonthMouseEnter={(event, date) => {
        if (period === "month") selection.hover(date);
        props.settings.onMonthMouseEnter?.(event, date);
      }}
      onYearMouseEnter={(event, date) => {
        if (period === "year") selection.hover(date);
        props.settings.onYearMouseEnter?.(event, date);
      }}
      onMonthSelect={(date) => {
        if (period === "month") selection.pick(date);
        props.settings.onMonthSelect?.(date);
      }}
      onYearSelect={(date) => {
        if (period === "year") selection.pick(date);
        props.settings.onYearSelect?.(date);
      }}
      onMouseLeave={(event) => {
        callHandler(props.root.onMouseLeave, event);
        selection.leave();
      }}
    />
  );

  return (
    <DayPickerContext value={period === "day" ? selection : null}>
      <ListOfAYearContext value={quarters}>
        <Show when={props.settings.presets} fallback={drawCalendar(props.root)}>
          {(presets) => (
            <div {...omit(props.root, "onMouseLeave")}>
              <PickerPresets
                presets={presets()}
                part={props.parts}
                onChoose={(value) => selection.choose(value, controller(), lowestLevel)}
              />
              {drawCalendar(props.parts("root"))}
            </div>
          )}
        </Show>
      </ListOfAYearContext>
    </DayPickerContext>
  );
}
