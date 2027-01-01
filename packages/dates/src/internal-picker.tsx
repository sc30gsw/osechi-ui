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
import { isSamePeriod } from "#/src/internal-periods.ts";
import { PickerPresets } from "#/src/internal-picker-presets.tsx";
import { createPickerSelection } from "#/src/internal-picker-selection.ts";
import {
  type PickerPresetPart,
  pickerSettings,
  type PickerSettings,
} from "#/src/internal-picker-settings.ts";
import type { CalendarLevel, DatePickerType, DateStringValue } from "#/src/types.ts";

type PickedPeriod = "day" | "month" | "year";

export type SettingsOfAPicker = CalendarSettings &
  PickerSettings<DatePickerType> & { readonly type: DatePickerType };

type PickerRootProps = {
  root: Omit<ComponentProps<"div">, "children">;
  settings: SettingsOfAPicker;
  period: PickedPeriod;
  parts: (name: "root" | PickerPresetPart) => StyledPart;
};

const lowestLevels = {
  day: "month",
  month: "year",
  year: "decade",
} as const satisfies Record<PickedPeriod, CalendarLevel>;

const settingsAndChildren = [...calendarSettings, ...pickerSettings, "children"] as const;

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

export function PickerRoot(props: PickerRootProps): JSX.Element {
  const period = untrack(() => props.period);
  const own = createOwnCalendar(props.settings);
  const controller = () => props.settings.controller ?? own;
  const selection = createPickerSelection(props.settings, period);
  const lowestLevel = lowestLevels[period];
  const marksOf = (date: DateStringValue, listed: PickedPeriod) => {
    if (period === listed) return selection.marksOf(date);
    const only = selection.single();
    return { selected: only !== null && isSamePeriod(date, only, listed) };
  };
  const drawCalendar = (given: object) => (
    <Calendar
      {...given}
      {...pickProps(props.settings, calendarSettings)}
      controller={controller()}
      minLevel={period === "day" ? props.settings.minLevel : lowestLevel}
      maxLevel={props.settings.maxLevel ?? (period === "day" ? undefined : "decade")}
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
    </DayPickerContext>
  );
}
