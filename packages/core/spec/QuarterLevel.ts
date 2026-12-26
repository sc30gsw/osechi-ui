import { levelSpec } from "#/spec/level-members.ts";

export const quarterLevelSpec = levelSpec({
  component: "QuarterLevel",
  mark: "quarter-level",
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
    component: "QuartersList",
    part: "quartersList",
    cell: "quartersListCell",
    control: "quartersListControl",
    parts: ["quartersListRow", "quartersListCell", "quartersListControl"],
    props: ["quartersListFormat", "getQuarterControlProps"],
    controls: 4,
    name: "quartersListFormat",
    controlProps: "getQuarterControlProps",
    last: "2022-10-01",
  },
});
