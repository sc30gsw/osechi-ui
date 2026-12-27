import { createContext, createMemo, flush, useContext } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { clampDate } from "#/src/clamp-date.ts";
import type { DateBounds } from "#/src/internal-bounds.ts";
import { useCalendarLink } from "#/src/internal-calendar-link.tsx";
import { dateLabel } from "#/src/internal-labels.ts";
import { dateStringOf, readDateTime } from "#/src/internal-values.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

type SelectPage = {
  readonly level: () => CalendarLevel;
  readonly page: () => DateStringValue;
  readonly locale: () => string | undefined;
  readonly bounds: () => DateBounds;
};

export const SelectPageContext = createContext<SelectPage | null>(null);

type SelectField = "month" | "year";

type LevelSelects = {
  readonly isShown: () => boolean;
  readonly isDisabled: () => boolean;
  readonly fields: () => readonly SelectField[];
  readonly optionsOf: (
    field: SelectField,
  ) => readonly { readonly value: number; readonly label: string }[];
  readonly chosenOf: (field: SelectField) => number;
  readonly choose: (field: SelectField, select: HTMLSelectElement) => void;
};

const yearsAround = { before: 100, after: 50 } as const;
const monthsOfAYear = 12;

const yearOf = (date: DateStringValue | null | undefined) =>
  date ? readDateTime(date)?.year : undefined;

export function createLevelSelects(): LevelSelects | undefined {
  const calendar = useCalendarLink();
  const page = useContext(SelectPageContext);
  const dates = useDatesContext();
  if (calendar === undefined || page === null) return undefined;
  const shown = createMemo(() => readDateTime(page.page()));
  const months = createMemo(() => {
    const locale = dates.getLocale(page.locale());
    return Array.from({ length: monthsOfAYear }, (_, month) => ({
      value: month,
      label: dateLabel(`2023-${String(month + 1).padStart(2, "0")}-01`, { format: "MMMM", locale }),
    }));
  });
  const years = createMemo(() => {
    const range = calendar.selects()?.yearsSelectRange;
    const { minDate, maxDate } = page.bounds();
    const current = yearOf(calendar.today()) ?? 0;
    const ends = [
      range?.[0] ?? yearOf(minDate) ?? current - yearsAround.before,
      range?.[1] ?? yearOf(maxDate) ?? current + yearsAround.after,
      shown()?.year ?? current,
    ];
    const first = Math.min(...ends);
    return Array.from({ length: Math.max(...ends) - first + 1 }, (_, index) => ({
      value: first + index,
      label: String(first + index),
    }));
  });
  const chosenOf = (field: SelectField) =>
    field === "month" ? (shown()?.month ?? 1) - 1 : (shown()?.year ?? years()[0].value);
  return {
    isShown: () => {
      const selects = calendar.selects();
      return page.level() !== "decade" && selects !== undefined;
    },
    isDisabled: () => {
      const [selects, date] = [calendar.selects(), shown()];
      return selects?.isDisabled === true || date === null;
    },
    fields: () => (page.level() === "month" ? ["month", "year"] : ["year"]),
    optionsOf: (field) => (field === "month" ? months() : years()),
    chosenOf,
    choose: (field, select) => {
      const value = Number(select.value);
      const chosen = shown()?.with(field === "month" ? { month: value + 1 } : { year: value });
      if (chosen === undefined) return;
      const { minDate, maxDate } = page.bounds();
      calendar.choose(toDateString(clampDate(minDate, maxDate, dateStringOf(chosen))));
      flush();
      select.value = String(chosenOf(field));
    },
  };
}
