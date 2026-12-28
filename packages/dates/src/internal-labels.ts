import { formatDateTime } from "#/src/internal-format.ts";
import { languageTag } from "#/src/internal-names.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { dateStringOf, invalidDate, readDateTime } from "#/src/internal-values.ts";
import { type DateLabelFormat, type DateValue, type DayOfWeek } from "#/src/types.ts";

export const defaultLabelFormats = {
  dateValue: "MMMM D, YYYY",
  monthValue: "MMMM YYYY",
  yearValue: "YYYY",
  quarterValue: "[Q]Q YYYY",
  weekValue: "MMM D, YYYY",
  monthLevel: "MMMM YYYY",
  yearLevel: "YYYY",
  decadeLevel: "YYYY",
  monthControl: "MMM",
  yearControl: "YYYY",
  quarterControl: "[Q]Q",
  weekday: "dd",
  dayName: "D MMMM YYYY",
} as const;

function readableLocale(locale: string): string {
  try {
    Intl.getCanonicalLocales(languageTag(locale));
    return locale;
  } catch {
    return "en";
  }
}

type LabelOptions<Label> = { format: DateLabelFormat<Label>; locale: string };

export function dateLabel<Label = string>(
  date: NonNullable<DateValue>,
  options: LabelOptions<Label>,
): Label | string {
  const dateTime = readDateTime(date);
  if (dateTime === null) return invalidDate;
  return typeof options.format === "function"
    ? options.format(dateStringOf(dateTime))
    : formatDateTime(dateTime, {
        format: options.format,
        locale: readableLocale(options.locale),
      });
}

type WeekdayLabelOptions<Label> = {
  locale: string;
  firstDayOfWeek?: DayOfWeek;
  format?: DateLabelFormat<Label>;
};

export function weekdayLabels<Label = string>(
  options: WeekdayLabelOptions<Label>,
): (Label | string)[] {
  const sunday = new (platformTemporal().PlainDate)(2023, 1, 1);
  return Array.from({ length: 7 }, (_, index) =>
    dateLabel(sunday.add({ days: (options.firstDayOfWeek ?? 1) + index }), {
      format: options.format ?? defaultLabelFormats.weekday,
      locale: options.locale,
    }),
  );
}
