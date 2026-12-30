export const formalModels = {
  controlledTabs: "formal/tabs/ControlledTabs.tla",
  dataGridRowFocus: "formal/data-grid-row-focus/DataGridRowFocus.tla",
  datesSelection: "formal/dates-selection/DatesSelection.tla",
  imageCropperGesture: "formal/image-cropper/CropperGesture.tla",
  imageCropperPlace: "formal/image-cropper/CropperPlace.tla",
  maskEdit: "formal/mask/MaskEdit.tla",
  maskHistory: "formal/mask/MaskHistory.tla",
  pinInput: "formal/pin-input/PinInput.tla",
  rovingList: "formal/tabs/RovingList.tla",
  rovingSpec: "formal/tabs/RovingSpec.tla",
  splitterDrag: "formal/splitter/SplitterDrag.tla",
  splitterPanes: "formal/splitter/SplitterPanes.tla",
  stepOver: "formal/tabs/StepOver.tla",
  timerRun: "formal/timer-run/TimerRun.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
