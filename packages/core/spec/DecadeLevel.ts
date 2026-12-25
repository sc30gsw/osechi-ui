import { levelSpec } from "#/spec/level-members.ts";
import { decadePage } from "#/spec/level-pages.ts";

export const decadeLevelSpec = levelSpec({
  ...decadePage,
  component: "DecadeLevel",
  mark: "decade-level",
});
