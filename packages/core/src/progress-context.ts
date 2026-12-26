import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";

export type ProgressOrientation = "horizontal" | "vertical";

export const progressParts = ["section", "label"] as const;

export type ProgressPart = (typeof progressParts)[number];

type ProgressContextValue = {
  orientation: () => ProgressOrientation | undefined;
  autoContrast: () => boolean | undefined;
  carried: Carrier<ProgressPart>;
};

export const ProgressContext = createContext<ProgressContextValue | null>(null);

export function useProgress(part: string): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (context === null) throw new Error(`${part} must be rendered inside Progress.Root.`);
  return context;
}
