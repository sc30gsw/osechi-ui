export const formalModels = {
  dataGridRowFocus: "formal/data-grid-row-focus/DataGridRowFocus.tla",
  pinInput: "formal/pin-input/PinInput.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
