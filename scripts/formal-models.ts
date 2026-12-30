export const formalModels = {
  dataGridRowSelection: "formal/data-grid-row-selection/DataGridRowSelection.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
