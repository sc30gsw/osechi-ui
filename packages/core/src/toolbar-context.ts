import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { Behaviour, toolbar } from "#/src/headless.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { VariableProp } from "#/src/style-props.ts";
import type { toolbarVariables } from "#/src/Toolbar.variables.ts";
import type { ToggleGroupValues } from "#/src/toolbar-toggle-group.ts";

export type ToolbarOrientation = "horizontal" | "vertical";

export type ToolbarCarriedPart = "group" | "toggle" | "divider";

export type ToolbarSize = VariableProp<typeof toolbarVariables, "toolbar-toggle-size">;

export type ToolbarContextValue = {
  readonly behaviour: Behaviour<typeof toolbar>;
  readonly orientation: () => ToolbarOrientation;
  readonly size: () => ToolbarSize;
  readonly isInDisabledFieldset: () => boolean;
  readonly carried: Carrier<ToolbarCarriedPart>;
};

export const ToolbarContext = createContext<ToolbarContextValue | null>(null);

export const useToolbar = requiredContext(ToolbarContext, "Toolbar");

export const ToolbarJoins = createContext(false);

type ToolbarToggleGroupContextValue = ToggleGroupValues & { readonly disabled: () => boolean };

export const ToolbarToggleGroupContext = createContext<ToolbarToggleGroupContextValue | null>(null);

export const useToolbarToggleGroup = requiredContext(
  ToolbarToggleGroupContext,
  "Toolbar.ToggleGroup",
);
