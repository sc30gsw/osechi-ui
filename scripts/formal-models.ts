export const formalModels = {
  dataGridRowFocus: "formal/data-grid-row-focus/DataGridRowFocus.tla",
  dataGridRowSelection: "formal/data-grid-row-selection/DataGridRowSelection.tla",
  drawerSwipe: "formal/drawer/DrawerSwipe.tla",
  imageCropperGesture: "formal/image-cropper/CropperGesture.tla",
  imageCropperPlace: "formal/image-cropper/CropperPlace.tla",
  pinInput: "formal/pin-input/PinInput.tla",
  treeDrag: "formal/tree/TreeDrag.tla",
  treeKeys: "formal/tree/TreeKeys.tla",
  treeLoad: "formal/tree/TreeLoad.tla",
  treeMove: "formal/tree/TreeMove.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
