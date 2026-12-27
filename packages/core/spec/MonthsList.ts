import { dateListSpec } from "#/spec/date-list-members.ts";

export const monthsListSpec = dateListSpec({
  component: "MonthsList",
  page: "year",
  format: "monthsListFormat",
  controlProps: "getMonthControlProps",
  columns: [3, 3, 3, 3],
  starts: [
    "2022-01-01",
    "2022-02-01",
    "2022-03-01",
    "2022-04-01",
    "2022-05-01",
    "2022-06-01",
    "2022-07-01",
    "2022-08-01",
    "2022-09-01",
    "2022-10-01",
    "2022-11-01",
    "2022-12-01",
  ],
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  inside: { date: "2022-05-11", at: 4 },
});
