import {
  type Behaviour,
  type Carrier,
  type collapsible,
  requiredContext,
  type sizeMod,
} from "@osechi/core/authoring";
import { createContext } from "solid-js";
import type { EscapePlace, ExpandingStatusAsk } from "#/src/internal-expanding-status-states.ts";

export type ExpandingStatusPart = "target" | "summary" | "details";

export type ExpandingStatusState = {
  readonly measured: boolean;
  readonly opened: boolean;
  readonly position: "static" | "top" | "bottom";
};

type ExpandingStatusContextValue = {
  readonly behaviour: Behaviour<typeof collapsible>;
  readonly opened: () => boolean;
  readonly ask: (what: ExpandingStatusAsk) => boolean;
  readonly answersEscape: (event: KeyboardEvent, where: EscapePlace) => void;
  readonly size: () => ReturnType<typeof sizeMod>;
  readonly state: () => ExpandingStatusState;
  readonly fadesTheSummary: () => boolean;
  readonly targetId: () => string | undefined;
  readonly nameTarget: (id: () => string) => void;
  readonly holdCard: () => void;
  readonly setSummary: (element: HTMLElement) => void;
  readonly setDetails: (element: HTMLElement) => void;
  readonly carried: Carrier<ExpandingStatusPart>;
};

export const ExpandingStatusContext = createContext<ExpandingStatusContextValue | null>(null);

export function useExpandingStatus(part: string): ExpandingStatusContextValue {
  return requiredContext(ExpandingStatusContext, "ExpandingStatus")(part);
}
