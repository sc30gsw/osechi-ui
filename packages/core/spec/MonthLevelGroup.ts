import { unbuilt } from "#/spec/fixtures.ts";
import { levelGroupSpec, walkedOn } from "#/spec/level-group-members.ts";
import { levelPage, monthSettingEntries } from "#/spec/level-members.ts";
import { monthPage } from "#/spec/level-pages.ts";

const { dated, walk } = walkedOn({ ...monthPage, component: "MonthLevelGroup" });

export const monthLevelGroupSpec = levelGroupSpec({
  ...monthPage,
  component: "MonthLevelGroup",
  pages: {
    labels: ["April 2022", "May 2022", "June 2022"],
    dates: ["2022-04-11", "2022-05-11", "2022-06-11"],
  },
  keys: {
    inside: {
      from: "2022-04-15",
      steps: [
        ["ArrowRight", "2022-04-16"],
        ["ArrowDown", "2022-04-23"],
        ["ArrowLeft", "2022-04-22"],
        ["ArrowUp", "2022-04-15"],
      ],
    },
    mirrored: {
      from: "2022-04-15",
      steps: [
        ["ArrowRight", "2022-04-14"],
        ["ArrowLeft", "2022-04-15"],
        ["ArrowLeft", "2022-04-16"],
      ],
    },
    columns: {
      from: "2022-04-30",
      steps: [
        ["ArrowRight", "2022-05-01", 1],
        ["ArrowLeft", "2022-04-30", 0],
        ["ArrowDown", "2022-05-07", 1],
        ["ArrowUp", "2022-04-30", 0],
      ],
    },
    edge: { from: "2022-03-28", keys: ["ArrowLeft", "ArrowUp"] },
    past: {
      disabled: ["2022-04-16", "2022-04-17"],
      from: "2022-04-15",
      steps: [
        ["ArrowRight", "2022-04-18"],
        ["ArrowLeft", "2022-04-15"],
      ],
    },
  },
  entries: [
    ...monthSettingEntries("MonthLevelGroup"),
    {
      id: "MonthLevelGroup.keys.week-and-month",
      says: "Home and End go to the ends of the week, and PageDown and PageUp to the same day of the month beside",
      about: "prop numberOfColumns",
      fixture: unbuilt("MonthLevelGroup", { month: levelPage, numberOfColumns: 2, ...dated() }),
      assert: (rendered) => {
        walk(rendered, {
          from: "2022-04-15",
          steps: [
            ["Home", "2022-04-11"],
            ["End", "2022-04-17"],
            ["PageDown", "2022-05-17", 1],
            ["PageUp", "2022-04-17", 0],
          ],
        });
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "MonthLevelGroup.keys.hidden-days",
      says: "an arrow key passes over a day that getDayProps hides",
      about: "prop getDayProps",
      fixture: unbuilt("MonthLevelGroup", {
        month: levelPage,
        getDayProps: (date: string) => ({ "data-date": date, hidden: date === "2022-04-16" }),
      }),
      assert: (rendered) => {
        walk(rendered, { from: "2022-04-15", steps: [["ArrowRight", "2022-04-17"]] });
      },
      status: "holds",
    },
  ],
});
