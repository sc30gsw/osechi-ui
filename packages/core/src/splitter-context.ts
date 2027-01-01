import type { JSX } from "@solidjs/web";
import { createContext } from "solid-js";
import { isRecord } from "#/src/box-mod.ts";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { SplitterPanel, SplitterSizing } from "#/src/splitter-types.ts";

export type SplitterPart = "pane";

const placed = Symbol("a pane of a Splitter");

export type PlacedPane = {
  readonly [placed]: true;
  readonly key: () => string;
  readonly panel: () => SplitterPanel;
  readonly id: () => string;
  readonly label: () => string | undefined;
  readonly element: () => JSX.Element;
};

export function placedPane(pane: Omit<PlacedPane, typeof placed>): PlacedPane {
  return { ...pane, [placed]: true };
}

export function isPlacedPane(child: unknown): child is PlacedPane {
  return isRecord(child) && placed in child;
}

type SplitterOfPanes = {
  readonly carried: Carrier<SplitterPart>;
  readonly placeOf: (key: string) => number;
  readonly splitter: () => SplitterSizing;
};

export const SplitterContext = createContext<SplitterOfPanes | null>(null);

export const useSplitter = requiredContext(SplitterContext, "Splitter");
