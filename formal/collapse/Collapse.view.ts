import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Collapse whose expanded changes at any time, under keepMounted, and which can leave the page";

type CollapseVars = {
  expanded: TlaValue;
  moving: TlaValue;
  kept: TlaValue;
  content: TlaValue;
  onPage: TlaValue;
};

export function state(vars: CollapseVars): Record<string, string> {
  return {
    Expanded: vars.expanded === true ? "yes" : "no",
    Size: vars.moving === true ? "moving" : "at rest",
    Content: vars.content === true ? "in the document" : "removed",
    "Keep mounted": vars.kept === true ? "on" : "off",
    Collapse: vars.onPage === true ? "on the page" : "gone",
  };
}

export function step(action: string): string {
  if (action === "change") return "expanded changes, and onTransitionStart is called";
  if (action === "settle") return "the size arrives";
  if (action === "finish") return "the last transition of this change ends";
  if (action === "finishStale") return "a transition of an interrupted change ends";
  if (action === "switchKeep") return "keepMounted is switched";
  if (action === "remove") return "the Collapse leaves the page";
  if (action === "mount") return "a new Collapse renders in its place";
  throw new Error(`${action} is no action of the Collapse model.`);
}
