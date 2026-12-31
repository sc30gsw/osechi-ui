export function platformTemporal(): typeof Temporal {
  if (typeof Temporal === "undefined") {
    throw new Error(
      "@osechi/dates needs the Temporal API, which this environment does not have. Load a polyfill that sets the global Temporal before any code of @osechi/dates runs: temporal-polyfill 0.3.0 or later, or @js-temporal/polyfill 0.5.0 or later.",
    );
  }
  return Temporal;
}

export const utc = "UTC";

const unknownTimeZone = "Etc/Unknown";

export const yearsOfACycle = 400;

export const daysOfACycle = 146_097;

const millisecondsOfACycle = daysOfACycle * 86_400_000;

const lastEpochMilliseconds = 8.64e15;

const farYear = 200_000;

export function localTimeZone(): string {
  const name: string | undefined = platformTemporal().Now.timeZoneId();
  return name === undefined || name === unknownTimeZone ? utc : name;
}

export function localNow(): Temporal.ZonedDateTime {
  return platformTemporal().Now.zonedDateTimeISO(localTimeZone());
}

function cyclesFromTheEnd(year: number): number {
  return Math.abs(year) > farYear ? Math.sign(year) : 0;
}

export function isInRange(epochMilliseconds: number): boolean {
  return Math.abs(epochMilliseconds) <= lastEpochMilliseconds;
}

export function dateTimeAt(
  epochMilliseconds: number,
  timeZone: string,
): Temporal.PlainDateTime | null {
  const whole = Math.trunc(epochMilliseconds);
  if (!isInRange(whole)) return null;
  const cycles = cyclesFromTheEnd((whole / millisecondsOfACycle) * yearsOfACycle);
  return platformTemporal()
    .Instant.fromEpochMilliseconds(whole - cycles * millisecondsOfACycle)
    .toZonedDateTimeISO(timeZone)
    .toPlainDateTime()
    .add({ years: cycles * yearsOfACycle });
}

export function epochMillisecondsOf(dateTime: Temporal.PlainDateTime, timeZone: string): number {
  const cycles = cyclesFromTheEnd(dateTime.year);
  const near = dateTime.subtract({ years: cycles * yearsOfACycle });
  return near.toZonedDateTime(timeZone).epochMilliseconds + cycles * millisecondsOfACycle;
}

export function moved(
  start: Temporal.PlainDateTime,
  duration: Temporal.DurationLike,
): Temporal.PlainDateTime | null {
  const milliseconds = platformTemporal().Duration.from(duration).total("milliseconds");
  return dateTimeAt(epochMillisecondsOf(start, utc) + milliseconds, utc);
}
