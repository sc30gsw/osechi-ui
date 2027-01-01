import { type Accessor, createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { TourBase, TourPart } from "#/src/tour-base.ts";
import type { TourPosition } from "#/src/tour-placement.ts";
import type { TransitionTiming } from "#/src/transition-timing.ts";

export type TourStage = {
  readonly placedBy: "tour" | "app";
  readonly position: Accessor<TourPosition | undefined>;
  readonly timing: Accessor<TransitionTiming>;
  readonly slides: Accessor<number | undefined>;
  readonly leftUndrawn?: () => void;
};

export const stageOfTheApp: TourStage = {
  placedBy: "app",
  position: () => undefined,
  timing: () => ({ duration: 0 }),
  slides: () => undefined,
};

export type TourContextValue = TourBase & {
  readonly carried: Carrier<TourPart>;
  readonly stage: TourStage;
};

export const TourContext = createContext<TourContextValue | null>(null);

export const useTour = requiredContext(TourContext, "Tour or Tour.Root");
