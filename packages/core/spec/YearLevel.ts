import { levelSpec } from "#/spec/level-members.ts";

export const yearLevelSpec = levelSpec({
  component: "YearLevel",
  mark: "year-level",
  page: "year",
  format: "yearLabelFormat",
  labels: {
    plain: "2022",
    tokens: "22/04",
    called: "#2022-04-11",
    japanese: "4月",
    unreadable: "Invalid Date",
  },
  dates: { inside: "2022-08-20", before: "2021-12-31", after: "2023-01-01" },
  table: {
    component: "MonthsList",
    part: "monthsList",
    cell: "monthsListCell",
    control: "monthsListControl",
    parts: ["monthsListRow", "monthsListCell", "monthsListControl"],
    props: ["monthsListFormat", "getMonthControlProps"],
    controls: 12,
    name: "monthsListFormat",
    controlProps: "getMonthControlProps",
    last: "2022-12-01",
  },
});
