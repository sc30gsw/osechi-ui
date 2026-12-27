import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { type ImageCropperController, wiringOf } from "#/src/create-image-cropper.ts";
import {
  type CropCorner,
  type ImageCropperPoint,
  type ImageCropperSize,
  pulledWidth,
} from "#/src/image-cropper-geometry.ts";
import {
  type CropperGesture,
  type CropperGrip,
  holds,
  isTap,
  lifted,
  motionOf,
  movedFar,
  noGesture,
  pressed,
} from "#/src/image-cropper-states.ts";

export const corners = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
] as const satisfies readonly CropCorner[];

const tapReach = 4;

type Contact = { readonly pressed: ImageCropperPoint; readonly now: ImageCropperPoint };

type Resize = { readonly corner: CropCorner; readonly size: ImageCropperSize };

type Pinch = {
  readonly distance: number;
  readonly zoom: number;
  readonly anchor: ImageCropperPoint;
};

type ViewportEvent = PointerEvent & { readonly currentTarget: HTMLElement };

type GestureOptions = {
  readonly controller: ImageCropperController;
  readonly disabled: Accessor<boolean>;
  readonly src: Accessor<string | undefined>;
  readonly overlay: () => HTMLElement | undefined;
};

type Rules = {
  readonly disabled: boolean;
  readonly resizable: boolean;
  readonly src: string | undefined;
};

const pointOf = (event: PointerEvent): ImageCropperPoint => ({
  x: event.clientX,
  y: event.clientY,
});

const between = (a: ImageCropperPoint, b: ImageCropperPoint): ImageCropperPoint => ({
  x: b.x - a.x,
  y: b.y - a.y,
});

const distanceOf = ({ x, y }: ImageCropperPoint) => Math.hypot(x, y);

function fromTheMiddle(viewport: Element, { x, y }: ImageCropperPoint): ImageCropperPoint {
  const { left, top, width, height } = viewport.getBoundingClientRect();
  return { x: x - left - width / 2, y: y - top - height / 2 };
}

export function createCropperGesture(options: GestureOptions) {
  const { controller } = options;
  const wiring = wiringOf(controller);
  const rules = createMemo<Rules>(
    () => ({
      disabled: options.disabled(),
      resizable: controller.resizable(),
      src: options.src(),
    }),
    {
      equals: (a, b) => a.disabled === b.disabled && a.resizable === b.resizable && a.src === b.src,
    },
  );
  const [movedUnder, setMovedUnder] = createSignal<Rules>();
  const contacts = new Map<number, Contact>();
  let gesture: CropperGesture = noGesture;
  let under: Rules | undefined;
  let resize: Resize | undefined;
  let pinch: Pinch | undefined;

  const drop = () => {
    gesture = noGesture;
    contacts.clear();
    resize = undefined;
    pinch = undefined;
  };
  const current = () => {
    const now = untrack(rules);
    if (under !== now) drop();
    under = now;
    return gesture;
  };
  const take = (next: CropperGesture) => {
    gesture = next;
    const moves = next.kind === "drag" || next.kind === "pinch";
    setMovedUnder(moves ? under : undefined);
  };
  const cornerOf = (target: EventTarget | null) =>
    target instanceof HTMLElement
      ? corners.find((corner) => corner === target.dataset.corner)
      : undefined;
  const gripOf = ({ target }: PointerEvent, corner: CropCorner | undefined): CropperGrip => {
    const isOnTheWindow =
      under?.resizable === true && target instanceof Node && options.overlay()?.contains(target);
    if (!isOnTheWindow) return "image";
    return corner === undefined ? "window" : "corner";
  };
  const fingers = (viewport: Element) => {
    const [first, second] = [...contacts.values()].map(({ now }) => now);
    const middle = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
    return {
      distance: distanceOf(between(first, second)),
      middle: fromTheMiddle(viewport, middle),
    };
  };
  const startPinch = (viewport: Element) => {
    const { distance, middle } = fingers(viewport);
    pinch = { distance, zoom: controller.getZoom(), anchor: wiring.anchorAt(middle) };
  };
  const pinchTo = (viewport: Element) => {
    if (pinch === undefined) return;
    const { distance, middle } = fingers(viewport);
    if (pinch.distance === 0) pinch = { ...pinch, distance };
    if (pinch.distance === 0 || pinch.zoom <= 0) return;
    wiring.pinch(pinch.zoom * (distance / pinch.distance), middle, pinch.anchor);
  };
  const centerOn = (viewport: Element, at: ImageCropperPoint) => {
    const point = fromTheMiddle(viewport, at);
    const window = untrack(wiring.layout)?.center;
    if (under?.resizable && window) wiring.moveWindow(between(window, point));
    else wiring.moveImage(between(point, { x: 0, y: 0 }));
  };
  const lift = (event: ViewportEvent) => {
    const from = current();
    if (!holds(from, event.pointerId)) return;
    contacts.delete(event.pointerId);
    resize = undefined;
    pinch = undefined;
    take(lifted(from, event.pointerId));
  };

  return {
    active: () => movedUnder() === rules(),
    onPointerDown: (event: ViewportEvent) => {
      const from = current();
      if (under?.disabled || event.button !== 0) return;
      const { pointerId: pointer, currentTarget: viewport } = event;
      const corner = cornerOf(event.target);
      const touch = event.pointerType === "touch";
      const next = pressed(from, { pointer, touch, on: gripOf(event, corner) });
      if (next === from) return;
      const at = pointOf(event);
      contacts.set(pointer, { pressed: at, now: at });
      if (next.kind === "resize") {
        const size = controller.getCropSize();
        resize = corner && size ? { corner, size } : undefined;
        viewport.focus({ preventScroll: true });
      }
      if (next.kind === "pinch") startPinch(viewport);
      viewport.setPointerCapture(pointer);
      take(next);
    },
    onPointerMove: (event: ViewportEvent) => {
      const from = current();
      const contact = contacts.get(event.pointerId);
      const motion = motionOf(from, event.pointerId);
      if (contact === undefined || motion === undefined) return;
      const now = pointOf(event);
      const by = between(contact.now, now);
      const travelled = between(contact.pressed, now);
      contacts.set(event.pointerId, { ...contact, now });
      if (distanceOf(travelled) > tapReach) gesture = movedFar(from, event.pointerId);
      if (motion === "image") wiring.moveImage(by);
      if (motion === "window") wiring.moveWindow(by);
      if (motion === "zoom") pinchTo(event.currentTarget);
      if (motion === "corner" && resize) {
        wiring.resizeWindow(resize.corner, pulledWidth(resize.size, resize.corner, travelled));
      }
    },
    onPointerUp: (event: ViewportEvent) => {
      if (isTap(current(), event.pointerId)) centerOn(event.currentTarget, pointOf(event));
      lift(event);
    },
    onPointerCancel: lift,
    onLostPointerCapture: lift,
  };
}
