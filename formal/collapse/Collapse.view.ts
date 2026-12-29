import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Collapse whose expanded changes at any time, and which can leave the page";

type CollapseVars = {
  expanded: TlaValue;
  moving: TlaValue;
  onPage: TlaValue;
};

export function state({ expanded, moving, onPage }: CollapseVars): string {
  if (onPage !== true) return "The Collapse is gone";
  if (moving === true) return expanded === true ? "Expanding" : "Collapsing";
  return expanded === true ? "Expanded" : "Collapsed";
}

export function step(action: string): string {
  if (action === "change") return "the caller flips expanded, and onTransitionStart is called";
  if (action === "settle") return "the size arrives";
  if (action === "finish") return "its last transition ends";
  if (action === "finishStale") return "a transition of an interrupted change ends";
  if (action === "switchKeep") return "keepMounted is switched";
  if (action === "remove") return "the Collapse leaves the page";
  if (action === "mount") return "a new Collapse renders in its place";
  throw new Error(`${action} is no action of the Collapse model.`);
}
