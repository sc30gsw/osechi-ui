import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type ActionBarPart = "divider" | "closeButton";

type ActionBarContextValue = {
  readonly close: () => void;
  readonly carried: Carrier<ActionBarPart>;
};

export const ActionBarContext = createContext<ActionBarContextValue | null>(null);

export const useActionBar = requiredContext(ActionBarContext, "ActionBar");
