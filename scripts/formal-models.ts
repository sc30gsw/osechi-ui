export const formalModels = {
  controlledTabs: "formal/tabs/ControlledTabs.tla",
  pinInput: "formal/pin-input/PinInput.tla",
  rovingList: "formal/tabs/RovingList.tla",
  rovingSpec: "formal/tabs/RovingSpec.tla",
  stepOver: "formal/tabs/StepOver.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
