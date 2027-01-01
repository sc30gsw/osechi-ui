import { type Accessor, createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { TourBase, TourPart } from "#/src/tour-base.ts";
import type { TourPosition } from "#/src/tour-placement.ts";

export type TourStage = {
  readonly position: Accessor<TourPosition | undefined>;
  readonly fade: Accessor<number>;
  readonly slides: Accessor<number | undefined>;
};

export type TourContextValue = TourBase & {
  readonly carried: Carrier<TourPart>;
  readonly stage?: TourStage;
};

export const TourContext = createContext<TourContextValue | null>(null);

export const useTour = requiredContext(TourContext, "Tour or Tour.Root");
