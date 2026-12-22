export const formalModels = {
  accordion: "formal/accordion/Accordion.tla",
  buttonStates: "formal/button-states/ButtonStates.tla",
  inputStates: "formal/input-states/InputStates.tla",
  modal: "formal/modal/Modal.tla",
  modalStack: "formal/modal-stack/ModalStack.tla",
  transitionStop: "formal/transition-stop/TransitionStop.tla",
  validationTiming: "formal/validation-timing/ValidationTiming.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
  seam: "formal/seam/Seam.tla",
  clickOutside: "formal/click-outside/ClickOutside.tla",
  colorScheme: "formal/color-scheme/ColorScheme.tla",
  nestedScheme: "formal/color-scheme/NestedScheme.tla",
  trapStack: "formal/focus/TrapStack.tla",
  bringBack: "formal/focus/BringBack.tla",
  focusReturn: "formal/focus/FocusReturn.tla",
  headroom: "formal/scroll/Headroom.tla",
  rovingList: "formal/tabs/RovingList.tla",
  stepOver: "formal/tabs/StepOver.tla",
  controlledTabs: "formal/tabs/ControlledTabs.tla",
  rovingSpec: "formal/tabs/RovingSpec.tla",
} as const;

export type FormalModel = (typeof formalModels)[keyof typeof formalModels];
