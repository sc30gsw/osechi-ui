import { dateListSpec } from "#/spec/date-list-members.ts";

export const quartersListSpec = dateListSpec({
  component: "QuartersList",
  page: "year",
  format: "quartersListFormat",
  controlProps: "getQuarterControlProps",
  columns: [4],
  starts: ["2022-01-01", "2022-04-01", "2022-07-01", "2022-10-01"],
  labels: ["Q1", "Q2", "Q3", "Q4"],
  inside: { date: "2022-05-11", at: 1 },
});
