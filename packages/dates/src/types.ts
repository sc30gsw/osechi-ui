/** A calendar date written `YYYY-MM-DD`, with no time zone. */
export type DateStringValue = string;

/** A date and time written `YYYY-MM-DD HH:mm:ss`, with no time zone. */
export type DateTimeStringValue = string;

/** A `Temporal.PlainDate` or `Temporal.PlainDateTime`, the platform's own or a polyfill's, whose types TypeScript keeps apart. */
export type PlainDateValue = {
  readonly [Symbol.toStringTag]: "Temporal.PlainDate" | "Temporal.PlainDateTime";
  toString: (options?: { calendarName?: "never" }) => string;
};

/** A date an app hands over. A `Date` is read by its local fields. */
export type DateValue = DateStringValue | Date | PlainDateValue | null;

/** The start and the end of a range, each `null` until it is picked. */
export type DatesRangeValue<Value = DateValue> = [Value | null, Value | null];

/** What a picker selects: one date, any number of dates, or a range. */
export type DatePickerType = "default" | "multiple" | "range";

/** The value of a picker of each type. An empty one is `null`, `[]` or `[null, null]`. */
export type DatePickerValue<
  Type extends DatePickerType = "default",
  Value = DateValue,
> = Type extends "range"
  ? DatesRangeValue<Value>
  : Type extends "multiple"
    ? Value[]
    : Value | null;

/** A day of the week, from `0` for Sunday to `6` for Saturday. */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** How to write a date in a label: a string of format tokens, or a function that gets the date as `YYYY-MM-DD`. */
export type DateLabelFormat<Label = string> = string | ((date: DateStringValue) => Label);

/** What a `DateFormatter` gets. */
export type DateFormatterInput = {
  type: DatePickerType;
  date: DatePickerValue<DatePickerType>;
  /** A BCP 47 language tag, such as `en` or `pt-BR`. An underscore is read as a hyphen. */
  locale: string;
  /** A string of format tokens, such as `MMMM D, YYYY`. */
  format: string;
  /** What stands between the two dates of a range. */
  labelSeparator: string;
};

/** What a calendar shows: the days of a month, the months of a year or the years of a decade. */
export type CalendarLevel = "month" | "year" | "decade";

/** Writes the value of a picker as text. */
export type DateFormatter = (input: DateFormatterInput) => string;

/** Whether a time is written with 24 hours, or with 12 and a day period. */
export type TimePickerFormat = "12h" | "24h";

/** What stands for the hours before noon and for those from noon on. */
export type TimePickerAmPmLabels = { am: string; pm: string };

/** Whether a `TimePicker` holds a time of the day, or a length of time that can pass 24 hours. */
export type TimePickerType = "time" | "duration";

/** One field of a `TimePicker`. */
export type TimePickerField = "hours" | "minutes" | "seconds" | "amPm";

/** Reads pasted text as the fields of a time, each `null` when the text does not hold it, or returns `null` when the text holds no time. For `12h`, `hours` counts to 12 and `amPm` is one of `amPmLabels`. For `24h`, `hours` is the hour of the day and `amPm` is not read. */
export type TimePickerPasteSplit = (input: {
  time: string;
  format: TimePickerFormat;
  amPmLabels: TimePickerAmPmLabels;
}) => {
  hours: number | null;
  minutes: number | null;
  seconds: number | null;
  amPm: string | null;
} | null;
