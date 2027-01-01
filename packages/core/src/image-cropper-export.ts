import {
  boxAround,
  type ImageCropperArea,
  type ImageCropperCropShape,
  radians,
  type ResolvedImageCropperFlip,
} from "#/src/image-cropper-geometry.ts";

/** @public */
export type GetCroppedImageOptions = {
  /** The format of the picture, `image/png` unless given. */
  type?: "image/png" | "image/jpeg" | "image/webp";
  /** From `0` to `1`, for `image/jpeg` and `image/webp`. */
  quality?: number;
  /** A `Blob` unless `dataURL` is given, which makes it a string. */
  output?: "blob" | "dataURL";
};

export type DataUrlOptions = GetCroppedImageOptions & { output: "dataURL" };

export type BlobOptions = GetCroppedImageOptions & { output?: "blob" };

/** @public */
export type GetCroppedImage = {
  (options: DataUrlOptions): Promise<string>;
  (options?: BlobOptions): Promise<Blob>;
  (options?: GetCroppedImageOptions): Promise<Blob | string>;
};

type Export = {
  readonly image: HTMLImageElement;
  readonly area: ImageCropperArea;
  readonly flip: ResolvedImageCropperFlip;
  readonly cropShape: ImageCropperCropShape;
};

function drawn({ image, area, flip, cropShape }: Export): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const paint = canvas.getContext("2d");
  if (paint === null) throw new Error("ImageCropper: this browser gives no 2d canvas to draw on");
  canvas.width = Math.max(1, area.width);
  canvas.height = Math.max(1, area.height);
  if (cropShape === "circle") {
    const middle = { x: canvas.width / 2, y: canvas.height / 2 };
    paint.arc(middle.x, middle.y, Math.min(middle.x, middle.y), 0, 2 * Math.PI);
    paint.clip();
  }
  const natural = { width: image.naturalWidth, height: image.naturalHeight };
  const box = boxAround(natural, area.rotation);
  paint.translate(box.width / 2 - area.x, box.height / 2 - area.y);
  paint.rotate(radians(area.rotation));
  paint.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
  paint.drawImage(image, -natural.width / 2, -natural.height / 2);
  return canvas;
}

export async function exportedImage(
  source: Export,
  { type = "image/png", quality, output = "blob" }: GetCroppedImageOptions,
): Promise<Blob | string> {
  const canvas = drawn(source);
  if (output === "dataURL") return canvas.toDataURL(type, quality);
  const blob = await new Promise<Blob | null>((made) => canvas.toBlob(made, type, quality));
  if (blob === null) throw new Error("ImageCropper: the browser made no picture of the crop");
  return blob;
}
