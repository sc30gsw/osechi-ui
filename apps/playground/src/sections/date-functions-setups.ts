export const dateFunctionsSectionId = "date-functions";

export const dateFunctionsFields = {
  date: { label: "Date", type: "date", first: "2022-05-19" },
  comparison: { label: "Date to compare", type: "date", first: "2022-05-31" },
  minDate: { label: "Earliest date", type: "date", first: "" },
  maxDate: { label: "Latest date", type: "date", first: "" },
  time: { label: "Time", type: "time", first: "10:30" },
  limit: { label: "Time to compare", type: "time", first: "12:00" },
} as const;

export type DateFunctionsField = keyof typeof dateFunctionsFields;

export const sundayFirst = "Start the week on Sunday";

export const dateFunctionsShown = {
  toDateString: "2022-05-19",
  toDateTimeString: "2022-05-19 00:00:00",
  getFormattedDate: "May 19, 2022",
  assignTime: "2022-05-19 10:30:00",
  clampDate: "2022-05-19 00:00:00",
  getQuarterStart: "2022-04-01",
  getStartOfWeek: "2022-05-16",
  getEndOfWeek: "2022-05-22",
  getMonthDays: "6 weeks, 2022-04-25 to 2022-06-05",
  isSameMonth: "true",
  isTimeBefore: "true",
  isTimeAfter: "false",
  getTimeRange: "10:30:00, 11:00:00, 11:30:00, 12:00:00",
} as const;
