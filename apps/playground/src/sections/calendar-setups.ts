import type { CalendarLevel } from "@osechi/dates";

export const calendarSectionId = "one-calendar-of-days-months-and-years";

export const calendarNames = {
  own: "A calendar that keeps its own page",
  held: "A calendar whose page the app holds",
  nativeSelects: "A calendar with a month and a year to choose",
  today: "A calendar that starts from today",
  modelled: "A calendar of four months, two at a time",
  shown: "The day of the page shown",
  refuses: "The app refuses every request",
  asked: "What the held calendar asked for",
  week: "A calendar that picks a week",
  weekTold: "The week picked",
  outside: "A calendar that buttons outside turn",
  outsideShown: "What the calendar outside shows",
  periods: "A calendar of years and months only",
  periodsTold: "What the years and months told the app",
} as const;

export type HeldPage = { readonly level: CalendarLevel; readonly date: string };

export const heldFirst = { level: "month", date: "2026-03-12" } as const satisfies HeldPage;

export const periodControls = {
  nextYear: "Next year",
  previousYear: "Previous year",
  nextDecade: "Next ten years",
  previousDecade: "Previous ten years",
} as const;

export const outsideButtons = {
  previous: "Go back",
  next: "Go on",
  years: "Show the years",
  nextYear: "One year on",
} as const;

export const calendarBounds = { minDate: "2019-12-10", maxDate: "2028-08-20" } as const;

export const modelledPages = {
  defaultDate: "2020-01-15",
  minDate: "2019-12-01",
  maxDate: "2020-03-31",
  numberOfColumns: 2,
  columnsToScroll: 1,
} as const;
