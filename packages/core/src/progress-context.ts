import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type ProgressOrientation = "horizontal" | "vertical";

export const progressParts = ["section", "label"] as const;

export type ProgressPart = (typeof progressParts)[number];

type ProgressContextValue = {
  orientation: () => ProgressOrientation | undefined;
  autoContrast: () => boolean | undefined;
  carried: Carrier<ProgressPart>;
};

export const ProgressContext = createContext<ProgressContextValue | null>(null);

export const useProgress = requiredContext(ProgressContext, "Progress.Root");
