import type { ComponentProps } from "@solidjs/web";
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

type ImageCropperContextValue = {
  readonly controller: ImageCropperController;
  readonly wiring: Wiring;
  readonly src: () => string | undefined;
  readonly crossOrigin: () => ComponentProps<"img">["crossorigin"];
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
