import { levelSpec, monthSettingEntries } from "#/spec/level-members.ts";
import { monthPage } from "#/spec/level-pages.ts";

export const monthLevelSpec = levelSpec({
  ...monthPage,
  component: "MonthLevel",
  mark: "month-level",
  entries: monthSettingEntries("MonthLevel"),
});
