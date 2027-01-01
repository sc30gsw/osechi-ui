import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type EmptyStatePart = "indicator" | "title" | "description" | "actions";

type EmptyStateContextValue = {
  readonly withBackground: () => boolean;
  readonly carried: Carrier<EmptyStatePart>;
};

export const EmptyStateContext = createContext<EmptyStateContextValue | null>(null);

export const useEmptyState = requiredContext(EmptyStateContext, "EmptyState");
