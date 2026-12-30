export const formalModels = {
  accordion: "formal/accordion/Accordion.tla",
  colorScheme: "formal/color-scheme/ColorScheme.tla",
  combobox: "formal/combobox/Combobox.tla",
  controlledTabs: "formal/tabs/ControlledTabs.tla",
  dataGridRowFocus: "formal/data-grid-row-focus/DataGridRowFocus.tla",
  datesSelection: "formal/dates-selection/DatesSelection.tla",
  drawerSwipe: "formal/drawer/DrawerSwipe.tla",
  editableFocus: "formal/editable/EditableFocus.tla",
  editableValue: "formal/editable/EditableValue.tla",
  groupValues: "formal/group-values/GroupValues.tla",
  heldText: "formal/held-text/HeldText.tla",
  inputStates: "formal/input-states/InputStates.tla",
  maskEdit: "formal/mask/MaskEdit.tla",
  maskHistory: "formal/mask/MaskHistory.tla",
  nativeSelect: "formal/native-select/NativeSelect.tla",
  pinInput: "formal/pin-input/PinInput.tla",
  radioCards: "formal/radio-group/RadioCards.tla",
  radioGroup: "formal/radio-group/RadioGroup.tla",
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
