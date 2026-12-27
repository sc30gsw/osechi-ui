import { levelSpec } from "#/spec/level-members.ts";
import { quarterPage } from "#/spec/level-pages.ts";

export const quarterLevelSpec = levelSpec({
  ...quarterPage,
  component: "QuarterLevel",
  mark: "quarter-level",
});
