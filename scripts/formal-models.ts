export const formalModels = {
  dataGridRowFocus: "formal/data-grid-row-focus/DataGridRowFocus.tla",
  dataGridRowSelection: "formal/data-grid-row-selection/DataGridRowSelection.tla",
  pinInput: "formal/pin-input/PinInput.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
