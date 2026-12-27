/** @public */
export type ImageCropperCropShape = "rectangle" | "circle";

/** @public */
export type ImageCropperFlip = { horizontal?: boolean; vertical?: boolean };

/** @public */
export type ResolvedImageCropperFlip = {
  readonly horizontal: boolean;
  readonly vertical: boolean;
};

/** @public */
export type ImageCropperSize = { readonly width: number; readonly height: number };

/** @public */
export type ImageCropperPoint = { readonly x: number; readonly y: number };

/**
 * A rectangle measured from the top left corner of the box around the rotated image.
 * @public
 */
export type ImageCropperArea = ImageCropperPoint &
  ImageCropperSize & {
    /** The rotation of the image in degrees. */
    readonly rotation: number;
  };

/** @public */
export type ImageCropperCropData = {
  /** The cropped rectangle in pixels of the image file. */
  readonly pixels: ImageCropperArea;
  /** The cropped rectangle in percent of the box around the rotated image, from 0 to 100. */
  readonly percent: ImageCropperArea;
};

export type CropCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export type CropWindow = ImageCropperPoint & { readonly width: number | undefined };

export const wholeWindow: CropWindow = { x: 0, y: 0, width: undefined };

export type CropScene = {
  readonly natural: ImageCropperSize;
  readonly view: ImageCropperSize;
  readonly aspectRatio: number | undefined;
  readonly rotation: number;
  readonly zoom: number;
  readonly offset: ImageCropperPoint;
  readonly window: CropWindow | undefined;
};

export type CropLayout = {
  readonly media: ImageCropperSize;
  readonly offset: ImageCropperPoint;
  readonly center: ImageCropperPoint;
  readonly size: ImageCropperSize;
};

type Turn = { readonly cos: number; readonly sin: number };

const smallestSide = 32;
const roundingError = 1e-8;
const noDirection = 1e-10;

export const centered: ImageCropperPoint = { x: 0, y: 0 };

export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function within(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}

function turnOf(degrees: number): Turn {
  return { cos: Math.cos(radians(degrees)), sin: Math.sin(radians(degrees)) };
}

function turned({ x, y }: ImageCropperPoint, { cos, sin }: Turn): ImageCropperPoint {
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function turnedBack({ x, y }: ImageCropperPoint, { cos, sin }: Turn): ImageCropperPoint {
  return { x: x * cos + y * sin, y: y * cos - x * sin };
}

function plus(a: ImageCropperPoint, b: ImageCropperPoint): ImageCropperPoint {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function minus(a: ImageCropperPoint, b: ImageCropperPoint): ImageCropperPoint {
  return { x: a.x - b.x, y: a.y - b.y };
}

function scaled({ width, height }: ImageCropperSize, by: number): ImageCropperSize {
  return { width: width * by, height: height * by };
}

export function boxAround(size: ImageCropperSize, degrees: number): ImageCropperSize {
  const cos = Math.abs(turnOf(degrees).cos);
  const sin = Math.abs(turnOf(degrees).sin);
  return {
    width: size.width * cos + size.height * sin,
    height: size.width * sin + size.height * cos,
  };
}

function heldIn(
  point: ImageCropperPoint,
  size: ImageCropperSize,
  box: ImageCropperSize,
): ImageCropperPoint {
  const x = Math.max(0, (box.width - size.width) / 2);
  const y = Math.max(0, (box.height - size.height) / 2);
  return { x: within(point.x, -x, x), y: within(point.y, -y, y) };
}

function widthIn(box: ImageCropperSize, aspect: number): number {
  return Math.min(box.width, box.height * aspect);
}

function sizeOf(width: number, aspect: number): ImageCropperSize {
  return { width, height: width / aspect };
}

export function shownSize(
  natural: ImageCropperSize,
  view: ImageCropperSize,
): ImageCropperSize | undefined {
  const scale = Math.min(view.width / natural.width, view.height / natural.height);
  return Number.isFinite(scale) && scale > 0 ? scaled(natural, scale) : undefined;
}

function aspectOf({ aspectRatio, view }: CropScene): number {
  return aspectRatio || view.width / view.height;
}

function fixedLayout(scene: CropScene, media: ImageCropperSize): CropLayout {
  const { view, rotation, zoom, offset } = scene;
  const aspect = aspectOf(scene);
  const box = boxAround(media, rotation);
  const room = {
    width: Math.min(box.width, view.width),
    height: Math.min(box.height, view.height),
  };
  const size = sizeOf(widthIn(room, aspect), aspect);
  return { media, center: centered, size, offset: heldIn(offset, size, scaled(box, zoom)) };
}

function heldOnImage(
  fromImage: ImageCropperPoint,
  size: ImageCropperSize,
  { zoom, rotation }: CropScene,
  media: ImageCropperSize,
): ImageCropperPoint {
  const turn = turnOf(rotation);
  const local = turnedBack(fromImage, turn);
  const held = heldIn(local, boxAround(size, rotation), scaled(media, zoom));
  const left = minus(local, held);
  const isThere = Math.max(Math.abs(left.x), Math.abs(left.y)) <= roundingError;
  return isThere ? fromImage : turned(held, turn);
}

function windowLayout(scene: CropScene, window: CropWindow, media: ImageCropperSize): CropLayout {
  const { view, rotation, zoom, offset } = scene;
  const aspect = aspectOf(scene);
  const unit = boxAround(sizeOf(1, aspect), rotation);
  const widest = Math.min(media.width / unit.width, media.height / unit.height);
  const wanted = window.width === undefined ? widest : window.width * media.width;
  const size = sizeOf(Math.min(wanted, widthIn(view, aspect), widest * zoom), aspect);
  const center = heldIn({ x: window.x * media.width, y: window.y * media.height }, size, view);
  const fromImage = minus(center, offset);
  const held = heldOnImage(fromImage, size, scene, media);
  return { media, center, size, offset: held === fromImage ? offset : minus(center, held) };
}

export function layoutOf(scene: CropScene): CropLayout | undefined {
  const media = shownSize(scene.natural, scene.view);
  if (media === undefined) return undefined;
  return scene.window === undefined
    ? fixedLayout(scene, media)
    : windowLayout(scene, scene.window, media);
}

function reach(at: number, direction: number, side: number): number {
  if (Math.abs(direction) < noDirection) return Infinity;
  return (Math.sign(direction) * (side / 2) - at) / direction;
}

function reachIn(
  from: ImageCropperPoint,
  direction: ImageCropperPoint,
  box: ImageCropperSize,
): number {
  return Math.min(reach(from.x, direction.x, box.width), reach(from.y, direction.y, box.height));
}

function windowAt(center: ImageCropperPoint, width: number, media: ImageCropperSize): CropWindow {
  return { x: center.x / media.width, y: center.y / media.height, width: width / media.width };
}

export function movedWindow(
  scene: CropScene,
  layout: CropLayout,
  by: ImageCropperPoint,
): CropWindow {
  const { media, center, size, offset } = layout;
  const inView = heldIn(plus(center, by), size, scene.view);
  const target = plus(heldOnImage(minus(inView, offset), size, scene, media), offset);
  const way = minus(target, center);
  const room = {
    width: scene.view.width - size.width,
    height: scene.view.height - size.height,
  };
  const part = within(reachIn(center, way, room), 0, 1);
  const end = { x: center.x + way.x * part, y: center.y + way.y * part };
  return windowAt(end, size.width, media);
}

function cornerSide(corner: CropCorner): ImageCropperPoint {
  return { x: corner.endsWith("left") ? -1 : 1, y: corner.startsWith("top") ? -1 : 1 };
}

export function pulledWidth(
  size: ImageCropperSize,
  corner: CropCorner,
  by: ImageCropperPoint,
): number {
  const side = cornerSide(corner);
  const slope = size.height / size.width;
  return size.width + (by.x * side.x + by.y * side.y * slope) / (1 + slope ** 2);
}

export function resizedWindow(
  scene: CropScene,
  layout: CropLayout,
  corner: CropCorner,
  width: number,
): CropWindow {
  const { media, center, size, offset } = layout;
  const side = cornerSide(corner);
  const slope = size.height / size.width;
  const fixed = {
    x: center.x - (side.x * size.width) / 2,
    y: center.y - (side.y * size.height) / 2,
  };
  const turn = turnOf(scene.rotation);
  const onImage = turnedBack(minus(fixed, offset), turn);
  const growing = [
    { x: side.x, y: 0 },
    { x: 0, y: side.y * slope },
    { x: side.x, y: side.y * slope },
  ];
  const widest = Math.min(
    ...growing.map((way) => reachIn(fixed, way, scene.view)),
    ...growing.map((way) => reachIn(onImage, turnedBack(way, turn), scaled(media, scene.zoom))),
  );
  const next = Math.min(widest, Math.max(width, smallestSide, smallestSide / slope));
  const middle = { x: fixed.x + (side.x * next) / 2, y: fixed.y + (side.y * next * slope) / 2 };
  return windowAt(middle, next, media);
}

export function toMillionths(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

export function cropDataOf(scene: CropScene, layout: CropLayout): ImageCropperCropData {
  const { zoom, rotation, natural } = scene;
  const box = boxAround(layout.media, rotation);
  const whole = boxAround(natural, rotation);
  const aspect = aspectOf(scene);
  const percentOf = (length: number, of: number) => within((length / of) * 100, 0, 100);
  const startOf = (side: number, at: number, length: number) => side / 2 + (at - length / 2) / zoom;
  const { center, offset, size } = layout;
  const percent = {
    x: percentOf(startOf(box.width, center.x - offset.x, size.width), box.width),
    y: percentOf(startOf(box.height, center.y - offset.y, size.height), box.height),
    width: percentOf(size.width / zoom, box.width),
    height: percentOf(size.height / zoom, box.height),
  };
  const width = Math.round((percent.width * whole.width) / 100);
  const height = Math.round((percent.height * whole.height) / 100);
  const pixels =
    whole.width >= whole.height * aspect
      ? { width: Math.round(height * aspect), height }
      : { width, height: Math.round(width / aspect) };
  const startIn = (part: number, side: number, length: number) =>
    Math.round(within((part * side) / 100, 0, Math.max(0, side - length)));
  return {
    pixels: {
      x: startIn(percent.x, whole.width, pixels.width),
      y: startIn(percent.y, whole.height, pixels.height),
      ...pixels,
      rotation,
    },
    percent: {
      x: toMillionths(percent.x),
      y: toMillionths(percent.y),
      width: toMillionths(percent.width),
      height: toMillionths(percent.height),
      rotation,
    },
  };
}

function isSameArea(a: ImageCropperArea, b: ImageCropperArea): boolean {
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height &&
    a.rotation === b.rotation
  );
}

export function isSameCrop(a: ImageCropperCropData, b: ImageCropperCropData): boolean {
  return isSameArea(a.pixels, b.pixels) && isSameArea(a.percent, b.percent);
}
