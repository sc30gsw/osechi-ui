import type { Accessor } from "solid-js";
import { useTour } from "#/src/tour-context.ts";
import type { TourLabels } from "#/src/tour-labels.ts";

/** @public */
export type TourControls = {
  /** The index of the step the tour is on, from 0. */
  step: Accessor<number>;
  stepsCount: Accessor<number>;
  setStep: (step: number) => void;
  /** Ends the tour, as its close button does. */
  close: () => void;
  labels: Accessor<TourLabels>;
};

/**
 * Reads the `Tour` or `Tour.Root` around the component that calls it, for a button or a step list of your own. It throws outside one.
 * @public
 */
export function createTour(): TourControls {
  const { step, stepsCount, setStep, close, labels } = useTour("createTour");
  return { step, stepsCount, setStep, close, labels };
}
