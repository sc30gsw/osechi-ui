import { unbuilt } from "#/spec/fixtures.ts";
import { levelGroupSpec, walkedOn } from "#/spec/level-group-members.ts";
import { levelPage, monthSettingEntries } from "#/spec/level-members.ts";
import { monthPage } from "#/spec/level-pages.ts";

const { dated, walk, turnsPages } = walkedOn({ ...monthPage, component: "MonthLevelGroup" });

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
    turns: {
      from: "2022-03-28",
      steps: [
        ["ArrowLeft", "2022-03-27"],
        ["ArrowDown", "2022-04-03"],
        ["ArrowRight", "2022-04-04"],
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
      says: "Home and End go to the ends of the week, and PageUp and PageDown, with Shift too, to the same day a month away, with the page turned when it is not shown",
      about: "prop onNext",
      fixture: unbuilt("MonthLevelGroup", { month: levelPage, ...dated() }),
      assert: (rendered) => {
        turnsPages(rendered);
        walk(rendered, {
          from: "2022-04-15",
          steps: [
            ["Home", "2022-04-11"],
            ["End", "2022-04-17"],
            ["PageDown", "2022-05-17"],
            ["PageUp", "2022-04-17"],
          ],
        });
        rendered.update({ numberOfColumns: 2 });
        walk(rendered, {
          from: "2022-04-15",
          steps: [
            ["PageDown", "2022-05-15", 1],
            ["PageUp", "2022-04-15", 0],
          ],
        });
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "MonthLevelGroup.keys.hidden-days",
      says: "with hideOutsideDates an arrow key turns the page where the days of the month end, and a day hidden by getDayProps is passed over",
      about: "prop hideOutsideDates",
      fixture: unbuilt("MonthLevelGroup", { month: levelPage, hideOutsideDates: true, ...dated() }),
      assert: (rendered) => {
        turnsPages(rendered);
        walk(rendered, { from: "2022-04-30", steps: [["ArrowRight", "2022-05-01"]] });
        rendered.update({
          getDayProps: (date: string) => ({ "data-date": date, hidden: date === "2022-05-02" }),
        });
        walk(rendered, { from: "2022-05-01", steps: [["ArrowRight", "2022-05-03"]] });
      },
      status: "holds",
    },
  ],
});
