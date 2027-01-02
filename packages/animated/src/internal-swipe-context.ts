import {
  type Behaviour,
  type Carrier,
  requiredContext,
  type swipeRows,
  type SwipeSide,
} from "@osechi/core/authoring";
import { type Accessor, createContext } from "solid-js";

export type SwipeActionsCarriedPart = "row" | "content" | "actions" | "action";

export type JoinedAction = {
  readonly side: Accessor<SwipeSide>;
  readonly element: () => HTMLElement | undefined;
  readonly leaveEnd: () => (() => void) | undefined;
};

export type JoinedRow = {
  readonly key: Accessor<string>;
  readonly element: () => HTMLElement | undefined;
  readonly isOff: () => boolean;
  readonly takesFullSwipe: () => boolean;
  readonly runFullSwipe: (side: SwipeSide) => void;
  readonly actionsOn: (side: SwipeSide) => readonly JoinedAction[];
};

type SwipeActionsContextValue = {
  readonly behaviour: Behaviour<typeof swipeRows>;
  readonly description: Accessor<string>;
  readonly close: () => void;
  readonly leave: (key: string, action: JoinedAction, isMain: boolean) => void;
  readonly settle: () => void;
  readonly join: (row: JoinedRow) => () => void;
  readonly carried: Carrier<SwipeActionsCarriedPart>;
};

type SwipeRowContextValue = {
  readonly key: Accessor<string>;
  readonly joinAction: (action: JoinedAction) => () => void;
};

type SwipeSideContextValue = { readonly side: Accessor<SwipeSide> };

export function inDocumentOrder<Joined extends { readonly element: () => HTMLElement | undefined }>(
  joined: Iterable<Joined>,
): Joined[] {
  return [...joined].toSorted((one, other) => {
    const [before, after] = [one.element(), other.element()];
    if (!before || !after) return 0;
    return before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });
}

export function findsAgain(
  action: JoinedAction,
  actionsNow: () => readonly JoinedAction[],
): () => JoinedAction | undefined {
  const before = actionsNow();
  const at = before.indexOf(action);
  const text = action.element()?.textContent;
  return () => {
    const now = actionsNow();
    if (now.includes(action)) return action;
    const other = now.length === before.length ? now[at] : undefined;
    return other?.element()?.textContent === text ? other : undefined;
  };
}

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
