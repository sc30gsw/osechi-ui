/** @public */
export type TimerValue = {
  /** The milliseconds counted by a stopwatch, or left of a countdown. Never less than 0. */
  readonly totalMs: number;
  readonly days: number;
  /** 0 to 23. */
  readonly hours: number;
  /** 0 to 59. */
  readonly minutes: number;
  /** 0 to 59. */
  readonly seconds: number;
  /** 0 to 999. */
  readonly milliseconds: number;
};

const lengths = {
  days: 86_400_000,
  hours: 3_600_000,
  minutes: 60_000,
  seconds: 1000,
  milliseconds: 1,
} as const;

/** @public */
export type TimerDuration =
  | { readonly [Unit in keyof typeof lengths]?: number }
  | Date
  | string
  | number;

/**
 * Splits a number of milliseconds into days, hours, minutes, seconds and milliseconds.
 *
 * @public
 */
export function getTimerValue(totalMs: number): TimerValue {
  const total = Math.max(0, totalMs);
  return {
    totalMs: total,
    days: Math.floor(total / lengths.days),
    hours: Math.floor((total / lengths.hours) % 24),
    minutes: Math.floor((total / lengths.minutes) % 60),
    seconds: Math.floor((total / lengths.seconds) % 60),
    milliseconds: Math.floor(total % 1000),
  };
}

const tokens: Readonly<Record<string, (value: TimerValue) => string>> = {
  DD: ({ days }) => padded(days, 2),
  D: ({ days }) => String(days),
  HH: ({ hours }) => padded(hours, 2),
  H: ({ hours }) => String(hours),
  mm: ({ minutes }) => padded(minutes, 2),
  m: ({ minutes }) => String(minutes),
  ss: ({ seconds }) => padded(seconds, 2),
  s: ({ seconds }) => String(seconds),
  SSS: ({ milliseconds }) => padded(milliseconds, 3),
  SS: ({ milliseconds }) => padded(Math.floor(milliseconds / 10), 2),
  S: ({ milliseconds }) => String(milliseconds),
};

const anyToken = new RegExp(Object.keys(tokens).join("|"), "g");

export function padded(value: number, digits: number): string {
  return String(value).padStart(digits, "0");
}

/**
 * Writes a number of milliseconds as text, such as `01:30` for the format `mm:ss`. `DD`, `HH`, `mm`
 * and `ss` have two digits and `D`, `H`, `m` and `s` as many as they need. `SSS` is the
 * milliseconds, `SS` the hundredths of a second and `S` the milliseconds with no leading zero.
 * These letters are replaced inside a word too.
 *
 * @public
 */
export function formatTimerValue(totalMs: number, format: string): string {
  const value = getTimerValue(totalMs);
  return format.replace(anyToken, (token) => tokens[token](value));
}

/**
 * Gives a length of time in milliseconds: an object adds its units, a number is kept, and a date or
 * the text of one is the time from now until it, which is negative for a past date. A date that is
 * not valid gives 0. It reads the clock for a date, so call it in an effect or an event handler.
 *
 * @public
 */
export function parseDuration(duration: TimerDuration): number {
  if (typeof duration === "number") return duration;
  if (typeof duration === "string" || duration instanceof Date) {
    const left = new Date(duration).getTime() - Date.now();
    return Number.isNaN(left) ? 0 : left;
  }
  const { days = 0, hours = 0, minutes = 0, seconds = 0, milliseconds = 0 } = duration;
  return (
    days * lengths.days +
    hours * lengths.hours +
    minutes * lengths.minutes +
    seconds * lengths.seconds +
    milliseconds
  );
}
