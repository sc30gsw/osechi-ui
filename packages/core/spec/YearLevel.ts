import { levelSpec } from "#/spec/level-members.ts";
import { yearPage } from "#/spec/level-pages.ts";

export const yearLevelSpec = levelSpec({
  ...yearPage,
  component: "YearLevel",
  mark: "year-level",
});
