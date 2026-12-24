import { levelSpec } from "#/spec/level-members.ts";

export const decadeLevelSpec = levelSpec({
  component: "DecadeLevel",
  mark: "decade-level",
  page: "decade",
  format: "decadeLabelFormat",
  labels: {
    plain: "2020 – 2029",
    tokens: "20/01 – 29/01",
    called: "#2020-01-01,2029-01-01",
    japanese: "1月 – 1月",
    unreadable: "Invalid Date – Invalid Date",
  },
  dates: { inside: "2027-05-20", before: "2019-12-31", after: "2030-01-01" },
  table: {
    component: "YearsList",
    part: "yearsList",
    cell: "yearsListCell",
    control: "yearsListControl",
    parts: ["yearsListRow", "yearsListCell", "yearsListControl"],
    props: ["yearsListFormat", "getYearControlProps"],
    controls: 10,
    name: "yearsListFormat",
    controlProps: "getYearControlProps",
    last: "2029-01-01",
  },
});
