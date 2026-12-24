import { dateLabel } from "#/src/internal-labels.ts";
import { type DateFormatter, type DateFormatterInput, type DateValue } from "#/src/types.ts";

function writtenDate(date: DateValue | undefined, input: DateFormatterInput): string {
  return date ? dateLabel(date, { format: input.format, locale: input.locale }) : "";
}

function defaultFormatter(input: DateFormatterInput): string {
  if (!Array.isArray(input.date)) return writtenDate(input.date, input);
  const written = input.date.map((date) => writtenDate(date, input));
  if (input.type === "multiple") return written.join(", ");
  const [start = "", end = ""] = written;
  return input.date[0] ? `${start} ${input.labelSeparator} ${end}` : "";
}

/**
 * Writes the value of a picker as text: one date in `format`, many dates joined with `, `, or a range as its start, `labelSeparator` and its end. A value with nothing picked gives `""`, and a range with only its start ends after the separator. `formatter` replaces all of this.
 *
 * @example getFormattedDate({ type: "range", date: ["2021-09-13", "2021-10-08"], locale: "en", format: "MMM D", labelSeparator: "–" }) // "Sep 13 – Oct 8"
 */
export function getFormattedDate(
  input: DateFormatterInput & { formatter?: DateFormatter },
): string {
  if (input.formatter === undefined) return defaultFormatter(input);
  return input.formatter({
    type: input.type,
    date: input.date,
    locale: input.locale,
    format: input.format,
    labelSeparator: input.labelSeparator,
  });
}
