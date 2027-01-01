import { imageCropperLook } from "#/spec/look/ImageCropper.ts";
import { imageCropperSpec } from "#/spec/ImageCropper.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const imageCropperRows = {
  ImageCropper: { function: { written: imageCropperSpec }, look: { written: imageCropperLook } },
  ImageCropperControls: { coveredBy: "ImageCropper" },
  ImageCropperImage: { coveredBy: "ImageCropper" },
  ImageCropperViewport: { coveredBy: "ImageCropper" },
} as const satisfies RegistryRows;

type Own = typeof imageCropperRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
