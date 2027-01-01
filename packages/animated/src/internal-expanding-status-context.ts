import {
  type Behaviour,
  type Carrier,
  type collapsible,
  requiredContext,
} from "@osechi/core/authoring";
import { createContext } from "solid-js";
import type { ExpandingStatusAsk } from "#/src/internal-expanding-status-states.ts";

export type ExpandingStatusPart = "target" | "summary" | "details";

export type ExpandingStatusState = {
  readonly "data-measured": "" | undefined;
  readonly "data-position": "static" | "top" | "bottom";
};

type ExpandingStatusContextValue = {
  readonly behaviour: Behaviour<typeof collapsible>;
  readonly opened: () => boolean;
  readonly ask: (what: ExpandingStatusAsk) => boolean;
  readonly size: () => string | undefined;
  readonly state: () => ExpandingStatusState;
  readonly targetId: () => string;
  readonly nameTarget: (given: () => string | undefined) => void;
  readonly setSummary: (element: HTMLElement) => void;
  readonly setDetails: (element: HTMLElement) => void;
  readonly carried: Carrier<ExpandingStatusPart>;
};

export const ExpandingStatusContext = createContext<ExpandingStatusContextValue | null>(null);

export function useExpandingStatus(part: string): ExpandingStatusContextValue {
  return requiredContext(ExpandingStatusContext, "ExpandingStatus")(part);
}
