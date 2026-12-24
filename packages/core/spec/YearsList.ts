import { dateListSpec } from "#/spec/date-list-members.ts";

export const yearsListSpec = dateListSpec({
  component: "YearsList",
  page: "decade",
  format: "yearsListFormat",
  controlProps: "getYearControlProps",
  columns: [3, 3, 3, 1],
  starts: [
    "2020-01-01",
    "2021-01-01",
    "2022-01-01",
    "2023-01-01",
    "2024-01-01",
    "2025-01-01",
    "2026-01-01",
    "2027-01-01",
    "2028-01-01",
    "2029-01-01",
  ],
  labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026", "2027", "2028", "2029"],
  inside: { date: "2023-05-11", at: 3 },
});
