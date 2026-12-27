import { getEndOfWeek } from "#/src/get-end-of-week.ts";
import { getStartOfWeek } from "#/src/get-start-of-week.ts";
import { dateLabel } from "#/src/internal-labels.ts";
import { datesOf } from "#/src/internal-selected-dates.ts";
import type { DateFormatterInput, DateStringValue, DayOfWeek } from "#/src/types.ts";

export function weeksText(input: DateFormatterInput, firstDayOfWeek: DayOfWeek): string {
  const written = (date: DateStringValue) =>
    dateLabel(date, { format: input.format, locale: input.locale });
  const start = (date: DateStringValue) => written(getStartOfWeek(date, firstDayOfWeek));
  const end = (date: DateStringValue) => written(getEndOfWeek(date, firstDayOfWeek));
  const span = (from: DateStringValue | null, to: DateStringValue | null) =>
    from === null ? "" : `${start(from)} ${input.labelSeparator} ${to === null ? "" : end(to)}`;
  const weeks = datesOf(input.type, input.date);
  switch (weeks.type) {
    case "default":
      return span(weeks.value, weeks.value);
    case "multiple":
      return weeks.value.map((date) => span(date, date)).join(", ");
    case "range":
      return span(...weeks.value);
  }
}
