import type { ImageCropperController, Wiring } from "#/src/create-image-cropper.ts";
import type { ImageCropperPoint } from "#/src/image-cropper-geometry.ts";

const step = 10;
const largeStep = 50;

const arrows: ReadonlyMap<string, ImageCropperPoint> = new Map([
  ["ArrowLeft", { x: -1, y: 0 }],
  ["ArrowRight", { x: 1, y: 0 }],
  ["ArrowUp", { x: 0, y: -1 }],
  ["ArrowDown", { x: 0, y: 1 }],
]);

const zooms: ReadonlyMap<string, number> = new Map([
  ["+", 1],
  ["=", 1],
  ["-", -1],
]);

const resizes: ReadonlyMap<string, number> = new Map([
  ["[", -1],
  ["{", -1],
  ["]", 1],
  ["}", 1],
]);

type Cropper = { readonly controller: ImageCropperController; readonly wiring: Wiring };

export function takesKey({ controller, wiring }: Cropper, event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return false;
  const { layout, moveImage, moveWindow, resizeWindow } = wiring;
  const far = event.shiftKey ? largeStep : step;
  const arrow = arrows.get(event.key);
  if (arrow !== undefined) {
    const move = controller.resizable() ? moveWindow : moveImage;
    move({ x: arrow.x * far, y: arrow.y * far });
    return true;
  }
  const zoom = zooms.get(event.key);
  if (zoom !== undefined) {
    controller.zoomBy(zoom * controller.zoomStep());
    return true;
  }
  const grows = resizes.get(event.key);
  const size = controller.getCropSize();
  if (grows === undefined || !controller.resizable() || !size || !layout()) return false;
  resizeWindow("bottom-right", size.width + grows * far);
  return true;
}
