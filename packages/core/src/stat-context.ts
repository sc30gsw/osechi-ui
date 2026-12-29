import type { JSX } from "@solidjs/web";
import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { StatDirection } from "#/src/stat-diff-text.ts";

export type StatPart = "icon" | "label" | "value" | "prefix" | "suffix" | "diff" | "diffIcon";

type StatContextValue = {
  readonly carried: Carrier<StatPart>;
  readonly positiveDirection: () => StatDirection | undefined;
  readonly asIcon: (icon: JSX.Element) => JSX.Element;
};

export const StatContext = createContext<StatContextValue | null>(null);

export const useStat = requiredContext(StatContext, "Stat");
