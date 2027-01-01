import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { JoinedItem } from "#/src/timeline-places.ts";
import type { Steps } from "#/src/timeline-steps.ts";

export type TimelinePart =
  | "item"
  | "itemBody"
  | "itemBullet"
  | "itemContent"
  | "itemOpposite"
  | "itemTitle";

type TimelineContextValue = {
  readonly align: () => "left" | "right";
  readonly autoContrast: () => boolean | undefined;
  readonly carried: Carrier<TimelinePart>;
  readonly join: () => JoinedItem;
  readonly steps: () => Steps;
};

export const TimelineContext = createContext<TimelineContextValue | null>(null);

export const useTimeline = requiredContext(TimelineContext, "Timeline");
