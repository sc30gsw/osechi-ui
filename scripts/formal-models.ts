export const formalModels = {
  imageCropperGesture: "formal/image-cropper/CropperGesture.tla",
  imageCropperPlace: "formal/image-cropper/CropperPlace.tla",
  validationMoves: "formal/validation-moves/ValidationMoves.tla",
} as const;

type ListedModel = (typeof formalModels)[keyof typeof formalModels];

export type FormalModel = ListedModel | `formal/${string}.tla.ts`;
