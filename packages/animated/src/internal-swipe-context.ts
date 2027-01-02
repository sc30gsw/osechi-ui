import {
  type Behaviour,
  type Carrier,
  requiredContext,
  type swipeRows,
  type SwipeAway,
  type SwipeSide,
} from "@osechi/core/authoring";
import { type Accessor, createContext } from "solid-js";

export type SwipeActionsCarriedPart = "row" | "content" | "actions" | "action";

export type JoinedRow = {
  readonly key: Accessor<string>;
  readonly element: () => HTMLElement | undefined;
  readonly isOff: () => boolean;
  readonly takesFullSwipe: () => boolean;
  readonly runFullSwipe: (side: SwipeSide) => void;
};

type SwipeActionsContextValue = {
  readonly behaviour: Behaviour<typeof swipeRows>;
  readonly description: Accessor<string>;
  readonly close: () => void;
  readonly leave: (key: string, away: SwipeAway, run: () => void) => void;
  readonly settle: () => void;
  readonly join: (row: JoinedRow) => () => void;
  readonly carried: Carrier<SwipeActionsCarriedPart>;
};

type SwipeRowContextValue = { readonly key: Accessor<string> };

type SwipeSideContextValue = { readonly side: Accessor<SwipeSide> };

export const SwipeActionsContext = createContext<SwipeActionsContextValue | null>(null);

export function useSwipeActions(part: string): SwipeActionsContextValue {
  return requiredContext(SwipeActionsContext, "SwipeActions")(part);
}

export const SwipeRowContext = createContext<SwipeRowContextValue | null>(null);

export function useSwipeRow(part: string): SwipeRowContextValue {
  return requiredContext(SwipeRowContext, "SwipeActions.Row")(part);
}

export const SwipeSideContext = createContext<SwipeSideContextValue | null>(null);

export function useSwipeSide(part: string): SwipeSideContextValue {
  return requiredContext(SwipeSideContext, "SwipeActions.Actions")(part);
}
