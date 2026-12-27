import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { ImageCropperController, Wiring } from "#/src/create-image-cropper.ts";

export type ImageCropperPart =
  | "viewport"
  | "image"
  | "overlay"
  | "resizeHandle"
  | "grid"
  | "gridLine"
  | "controls"
  | "zoomSlider";

export type ImageCropperCrossOrigin = "" | "anonymous" | "use-credentials";

type ImageCropperContextValue = {
  readonly controller: ImageCropperController;
  readonly wiring: Wiring;
  readonly src: () => string | undefined;
  readonly crossOrigin: () => ImageCropperCrossOrigin | undefined;
  readonly withGrid: () => boolean;
  readonly disabled: () => boolean;
  readonly carried: Carrier<ImageCropperPart>;
};

export const ImageCropperContext = createContext<ImageCropperContextValue | null>(null);

export function useImageCropper(part: string): ImageCropperContextValue {
  const context = useContext(ImageCropperContext);
  if (context === null) throw new Error(`${part} must be rendered inside ImageCropper.`);
  return context;
}
