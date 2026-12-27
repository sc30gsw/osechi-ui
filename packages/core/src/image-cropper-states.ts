import { toMillionths } from "#/src/image-cropper-geometry.ts";

export type CropperGrip = "image" | "window" | "corner";

export type CropperPress = {
  readonly pointer: number;
  readonly touch: boolean;
  readonly on: CropperGrip;
};

type Held = {
  readonly pointer: number;
  readonly touch: boolean;
  readonly moves: "image" | "window";
};

export type CropperGesture =
  | { readonly kind: "none" }
  | { readonly kind: "resize"; readonly pointer: number }
  | { readonly kind: "drag"; readonly held: Held; readonly still: boolean }
  | { readonly kind: "pinch"; readonly held: readonly [Held, Held] };

export type CropperMotion = "image" | "window" | "corner" | "zoom";

export const noGesture: CropperGesture = { kind: "none" };

export function holds(gesture: CropperGesture, pointer: number): boolean {
  switch (gesture.kind) {
    case "none":
      return false;
    case "resize":
      return gesture.pointer === pointer;
    case "drag":
      return gesture.held.pointer === pointer;
    case "pinch":
      return gesture.held.some((held) => held.pointer === pointer);
  }
}

export function pressed(
  gesture: CropperGesture,
  { pointer, touch, on }: CropperPress,
): CropperGesture {
  const held: Held = { pointer, touch, moves: on === "image" ? "image" : "window" };
  if (gesture.kind === "none") {
    return on === "corner" ? { kind: "resize", pointer } : { kind: "drag", held, still: true };
  }
  const joins =
    gesture.kind === "drag" && touch && gesture.held.touch && gesture.held.pointer !== pointer;
  return joins ? { kind: "pinch", held: [gesture.held, held] } : gesture;
}

export function motionOf(gesture: CropperGesture, pointer: number): CropperMotion | undefined {
  if (!holds(gesture, pointer) || gesture.kind === "none") return undefined;
  if (gesture.kind === "resize") return "corner";
  return gesture.kind === "pinch" ? "zoom" : gesture.held.moves;
}

export function movedFar(gesture: CropperGesture, pointer: number): CropperGesture {
  return gesture.kind === "drag" && gesture.still && holds(gesture, pointer)
    ? { ...gesture, still: false }
    : gesture;
}

export function lifted(gesture: CropperGesture, pointer: number): CropperGesture {
  if (!holds(gesture, pointer)) return gesture;
  const left =
    gesture.kind === "pinch" ? gesture.held.find((held) => held.pointer !== pointer) : undefined;
  return left === undefined ? noGesture : { kind: "drag", held: left, still: false };
}

export function isTap(gesture: CropperGesture, pointer: number): boolean {
  return gesture.kind === "drag" && gesture.still && holds(gesture, pointer);
}

type Point = { readonly x: number; readonly y: number };

export type CropPlace =
  | { readonly at: Point; readonly mediaWidth: number }
  | { readonly middle: Point; readonly anchor: Point };

export type KeptPlace = {
  readonly from: CropPlace;
  readonly offset: Point;
  readonly mediaWidth: number;
};

export const firstPlace: CropPlace = { at: { x: 0, y: 0 }, mediaWidth: 0 };

function rescaled({ x, y }: Point, from: number, to: number): Point {
  if (from === to || from === 0 || to === 0) return { x, y };
  return { x: (x * to) / from, y: (y * to) / from };
}

export function anchorOf(middle: Point, offset: Point, zoom: number): Point {
  return { x: (middle.x - offset.x) / zoom, y: (middle.y - offset.y) / zoom };
}

export function offsetAt({ x, y }: Point, anchor: Point, zoom: number): Point {
  return { x: x - anchor.x * zoom, y: y - anchor.y * zoom };
}

export function keptPlace(
  last: KeptPlace | undefined,
  place: CropPlace,
  now: {
    readonly zoom: number;
    readonly mediaWidth: number;
    readonly hold: (offset: Point) => Point;
  },
): KeptPlace {
  const { zoom, mediaWidth, hold } = now;
  const before =
    last?.from === place
      ? last
      : "at" in place
        ? { offset: place.at, mediaWidth: place.mediaWidth }
        : { offset: offsetAt(place.middle, place.anchor, zoom), mediaWidth };
  if (mediaWidth === 0) return { from: place, ...before };
  return {
    from: place,
    offset: hold(rescaled(before.offset, before.mediaWidth, mediaWidth)),
    mediaWidth,
  };
}

export type CropperImage = {
  readonly source: string;
  readonly width: number;
  readonly height: number;
};

export function isSameImage(a: CropperImage | undefined, b: CropperImage): boolean {
  return a !== undefined && a.source === b.source && a.width === b.width && a.height === b.height;
}

export function zoomAsked(next: number, least: number, most: number): number | undefined {
  if (!Number.isFinite(next)) return undefined;
  return Math.min(Math.max(toMillionths(next), least), most);
}
