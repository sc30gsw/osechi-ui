export const formalModels = {
  dataGridRowFocus: "formal/data-grid-row-focus/DataGridRowFocus.tla",
  dataGridRowSelection: "formal/data-grid-row-selection/DataGridRowSelection.tla",
  datesSelection: "formal/dates-selection/DatesSelection.tla",
  drawerSwipe: "formal/drawer/DrawerSwipe.tla",
  maskEdit: "formal/mask/MaskEdit.tla",
  maskHistory: "formal/mask/MaskHistory.tla",
  pinInput: "formal/pin-input/PinInput.tla",
  splitterDrag: "formal/splitter/SplitterDrag.tla",
  splitterPanes: "formal/splitter/SplitterPanes.tla",
  timerRun: "formal/timer-run/TimerRun.tla",
  treeDrag: "formal/tree/TreeDrag.tla",
  treeKeys: "formal/tree/TreeKeys.tla",
  treeLoad: "formal/tree/TreeLoad.tla",
  treeMove: "formal/tree/TreeMove.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
