export const formalModels = {
  accordion: "formal/accordion/Accordion.tla",
  buttonStates: "formal/button-states/ButtonStates.tla",
  carousel: "formal/carousel/Carousel.tla",
  carouselAutoplay: "formal/carousel/Autoplay.tla",
  colorScheme: "formal/color-scheme/ColorScheme.tla",
  combobox: "formal/combobox/Combobox.tla",
  controlledTabs: "formal/tabs/ControlledTabs.tla",
  datesSelection: "formal/dates-selection/DatesSelection.tla",
  dropzone: "formal/dropzone/Dropzone.tla",
  dropzoneFullScreen: "formal/dropzone/DropzoneFullScreen.tla",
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
