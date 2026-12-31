export const formalModels = {
  drawerSwipe: "formal/drawer/DrawerSwipe.tla",
  imageCropperGesture: "formal/image-cropper/CropperGesture.tla",
  imageCropperPlace: "formal/image-cropper/CropperPlace.tla",
  treeDrag: "formal/tree/TreeDrag.tla",
  treeKeys: "formal/tree/TreeKeys.tla",
  treeLoad: "formal/tree/TreeLoad.tla",
  treeMove: "formal/tree/TreeMove.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
