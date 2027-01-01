import { createSignal } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import type { useDayPicker, WeekControls } from "#/src/internal-day-picker.tsx";
import { dateLabel, defaultLabelFormats } from "#/src/internal-labels.ts";
import type { createPickerSelection } from "#/src/internal-picker-selection.ts";
import type { WeeksSettings } from "#/src/internal-picker-settings.ts";
import { addPeriods } from "#/src/internal-periods.ts";
import { startOfWeek, weekFrom, weekNumber } from "#/src/internal-weeks.ts";
import type { DateStringValue, DayOfWeek } from "#/src/types.ts";

type PickedWeeks = {
  readonly picker: NonNullable<ReturnType<typeof useDayPicker>>;
  readonly marksOfDay: (date: DateStringValue) => object;
  readonly leave: () => void;
};

export function createWeeks(
  settings: Pick<WeeksSettings, "getWeekControlProps" | "locale">,
  selection: ReturnType<typeof createPickerSelection>,
  firstDayOfWeek: () => DayOfWeek,
): PickedWeeks {
  const dates = useDatesContext();
  const weekStart = (date: DateStringValue) => startOfWeek(date, firstDayOfWeek());
  const [hovered, setHovered] = createSignal<DateStringValue | null>(null);
  const givenTo = (start: DateStringValue) => settings.getWeekControlProps?.(start) ?? {};
  const isOff = (start: DateStringValue) => Boolean(givenTo(start).disabled);
  const nameOf = (start: DateStringValue) => {
    const [first, last] = [start, addPeriods(start, 6, "day")].map((date) =>
      dateLabel(date, {
        format: defaultLabelFormats.dayName,
        locale: dates.getLocale(settings.locale),
      }),
    );
    return `${weekNumber(weekFrom(start, firstDayOfWeek()))}, ${first} – ${last}`;
  };
  const weeks: WeekControls = {
    hovered,
    propsOf: (start) => {
      const { selected } = selection.marksOf(start);
      return {
        selected,
        "data-autofocus": selected || undefined,
        "aria-label": nameOf(start),
        ...givenTo(start),
      };
    },
    pick: (start) => {
      if (!isOff(start)) selection.pick(start);
    },
    hover: (start) => {
      setHovered(start);
      selection.hover(start);
    },
  };
  return {
    picker: {
      pick: (date) => weeks.pick(weekStart(date)),
      hover: (date) => weeks.hover(weekStart(date)),
      weeks,
    },
    marksOfDay: (date) => {
      const start = weekStart(date);
      const { "data-autofocus": _, ...marks } = selection.marksOf(start);
      const given = givenTo(start);
      return {
        ...marks,
        ...("selected" in given && { selected: Boolean(given.selected) }),
        "data-week-hovered": hovered() === start || undefined,
        ...(given.disabled && { disabled: true }),
      };
    },
    leave: () => {
      setHovered(null);
    },
  };
}
