import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the cropper place view";

export const title =
  "One image of a cropper that holds its own zoom: where it is as it is zoomed, moved, turned and replaced";

type Vars = { image: TlaValue; zoom: TlaValue; offset: TlaValue };

export function state({ image, zoom, offset }: Vars): string {
  if (stringIn(image, where) === "none") return "No image is shown";
  const at = numberIn(offset, where);
  if (at === 0) return "The image is in the middle";
  return Math.abs(at) === numberIn(zoom, where) - 1
    ? "The image is as far to a side as it still fills the window"
    : "The image is between the middle and a side";
}

const steps: Readonly<Record<string, string>> = {
  zoomIn: "the user zooms in",
  zoomOut: "the user zooms out",
  pinchIn: "two fingers go apart",
  pinchOut: "two fingers come together",
  panLeft: "the user moves the image",
  panRight: "the user moves the image",
  turn: "the user rotates the image",
  resize: "the cropper changes its width",
  load_A: "an image loads",
  load_B: "an image loads",
  unload: "the image goes, or fails to load",
  reset: "Reset",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the cropper place model.`);
  return told;
}
