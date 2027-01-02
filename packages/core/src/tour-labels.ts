/** @public */
export type TourLabels = {
  /** The button that ends the tour. It is there on every step, the last one too. */
  skip: string;
  back: string;
  next: string;
  /** The button that ends the tour on its last step, and the accessible name of the close button. */
  close: string;
  /** The text between the buttons, which a screen reader is told at each step. It also names a tooltip without a title. */
  stepCounter: (current: number, total: number) => string;
  /** The accessible name of a beacon. In `mode="beacon"` the step's title follows it when that is text. */
  beacon: string;
};

export const defaultTourLabels: TourLabels = {
  skip: "Skip",
  back: "Back",
  next: "Next",
  close: "Close",
  stepCounter: (current, total) => `${current} of ${total}`,
  beacon: "Start tour",
};
