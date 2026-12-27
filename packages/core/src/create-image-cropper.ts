import { createUncontrolled } from "@osechi/primitives";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  flush,
  latest,
  untrack,
} from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { access, type MaybeAccessor } from "#/src/access.ts";
import {
  type BlobOptions,
  type DataUrlOptions,
  exportedImage,
  type GetCroppedImage,
  type GetCroppedImageOptions,
} from "#/src/image-cropper-export.ts";
import {
  centered,
  type CropCorner,
  cropDataOf,
  type CropLayout,
  type CropScene,
  type CropWindow,
  type ImageCropperArea,
  type ImageCropperCropData,
  type ImageCropperCropShape,
  type ImageCropperFlip,
  type ImageCropperPoint,
  type ImageCropperSize,
  isSameCrop,
  layoutOf,
  movedWindow,
  resizedWindow,
  type ResolvedImageCropperFlip,
  shownSize,
  wholeWindow,
} from "#/src/image-cropper-geometry.ts";
import {
  anchorOf,
  type CropperImage,
  type CropPlace,
  firstPlace,
  isSameImage,
  keptPlace,
  type KeptPlace,
  offsetAt,
  zoomAsked,
} from "#/src/image-cropper-states.ts";

/** @public */
export type ImageCropperControllerOptions = {
  /** Lets the user move the window and drag its corners. The image then always fills the window, rotated or not. */
  resizable?: MaybeAccessor<boolean | undefined>;
  /** The width of the window over its height, such as `16 / 9`, which the viewport takes too. That of the viewport unless given. */
  aspectRatio?: MaybeAccessor<number | undefined>;
  /** `circle` makes the window square and cuts a circle out of it. `rectangle` unless given. */
  cropShape?: MaybeAccessor<ImageCropperCropShape | undefined>;
  /** The zoom, for an app that holds it. */
  zoom?: MaybeAccessor<number | undefined>;
  /** The first zoom, and the one `reset` goes back to. `1` unless given. */
  defaultZoom?: number;
  /** `1` unless given. */
  minZoom?: MaybeAccessor<number | undefined>;
  /** `5` unless given. */
  maxZoom?: MaybeAccessor<number | undefined>;
  /** How far one key press, or a wheel turn of 100 pixels, zooms. `0.1` unless given. */
  zoomStep?: MaybeAccessor<number | undefined>;
  /** The rotation in degrees, for an app that holds it. */
  rotation?: MaybeAccessor<number | undefined>;
  /** The first rotation, and the one `reset` goes back to. `0` unless given. */
  defaultRotation?: number;
  /** Which ways the image is mirrored, for an app that holds it. */
  flip?: MaybeAccessor<ImageCropperFlip | undefined>;
  /** The first flip, and the one `reset` goes back to. */
  defaultFlip?: ImageCropperFlip;
  onZoomChange?: (zoom: number) => void;
  onRotationChange?: (rotation: number) => void;
  onFlipChange?: (flip: ResolvedImageCropperFlip) => void;
  /** Called with the cropped rectangle each time it changes, while the user drags too. */
  onCropChange?: (data: ImageCropperCropData) => void;
};

/** @public */
export type ImageCropperController = {
  readonly resizable: Accessor<boolean>;
  readonly zoom: Accessor<number>;
  readonly rotation: Accessor<number>;
  readonly flip: Accessor<ResolvedImageCropperFlip>;
  /** How far the image is moved from the middle of the viewport, in pixels. */
  readonly crop: Accessor<ImageCropperPoint>;
  /** The size of the window in pixels of the viewport, `null` until the image and the viewport are measured. */
  readonly cropSize: Accessor<ImageCropperSize | null>;
  /** The zoom as it is at the call, a change asked for just before included, and without being tracked. */
  getZoom: () => number;
  /** As `getZoom`, for the rotation. */
  getRotation: () => number;
  /** As `getZoom`, for the flip. */
  getFlip: () => ResolvedImageCropperFlip;
  /** As `getZoom`, for the offset of the image. */
  getCrop: () => ImageCropperPoint;
  /** As `getZoom`, for the size of the window. */
  getCropSize: () => ImageCropperSize | null;
  /** `1` for a circle, and `undefined` while the window follows the viewport. */
  readonly aspectRatio: Accessor<number | undefined>;
  readonly cropShape: Accessor<ImageCropperCropShape>;
  readonly minZoom: Accessor<number>;
  readonly maxZoom: Accessor<number>;
  readonly zoomStep: Accessor<number>;
  /** Zooms to a value, or to the nearest limit. */
  setZoom: (zoom: number) => void;
  zoomBy: (delta: number) => void;
  setRotation: (degrees: number) => void;
  rotateBy: (degrees: number) => void;
  flipHorizontal: () => void;
  flipVertical: () => void;
  /** Moves the image to an offset, or to the nearest one allowed. */
  setCrop: (crop: ImageCropperPoint) => void;
  /** Puts the image back in the middle, makes the window whole and asks for the first zoom, rotation and flip. */
  reset: () => void;
  /** The `pixels` of the crop as it is at the call, or `null` before the image is measured. */
  getCropData: () => ImageCropperArea | null;
  /** Draws the crop. Fails before the image has loaded, and for an image of another site unless that site allows it and `crossOrigin` is given. */
  getCroppedImage: GetCroppedImage;
};

type LoadedImage = CropperImage & {
  readonly element: HTMLImageElement;
  readonly isWanted: () => boolean;
};

export type Wiring = {
  readonly layout: Accessor<CropLayout | undefined>;
  readonly handles: <T>(event: Event, act: () => T) => T;
  readonly measures: (size: () => ImageCropperSize) => void;
  readonly loads: (element: HTMLImageElement, isWanted: () => boolean) => void;
  readonly unloads: (element: HTMLImageElement | undefined) => void;
  readonly moveImage: (by: ImageCropperPoint) => void;
  readonly moveWindow: (by: ImageCropperPoint) => void;
  readonly resizeWindow: (corner: CropCorner, width: number) => void;
  readonly wheel: (turned: number) => boolean;
  readonly anchorAt: (middle: ImageCropperPoint) => ImageCropperPoint;
  readonly pinch: (zoom: number, middle: ImageCropperPoint, anchor: ImageCropperPoint) => void;
};

const wirings = new WeakMap<ImageCropperController, Wiring>();

export function wiringOf(controller: ImageCropperController): Wiring {
  const wiring = wirings.get(controller);
  if (wiring === undefined) {
    throw new Error("ImageCropper: give controller what createImageCropper returned, not a copy.");
  }
  return wiring;
}

function wholeFlip(flip: ImageCropperFlip | undefined): ResolvedImageCropperFlip {
  return { horizontal: Boolean(flip?.horizontal), vertical: Boolean(flip?.vertical) };
}

function isSameFlip(a: ResolvedImageCropperFlip, b: ResolvedImageCropperFlip): boolean {
  return a.horizontal === b.horizontal && a.vertical === b.vertical;
}

const noSize: ImageCropperSize = { width: 0, height: 0 };

/**
 * The state of one `ImageCropper`, for an app that drives it or draws its crop. Give it to the
 * `controller` of that `ImageCropper`.
 *
 * ```tsx
 * const cropper = createImageCropper({ aspectRatio: 1 });
 * <ImageCropper controller={cropper} src={photo} />
 * <Button onClick={() => cropper.rotateBy(90)}>Rotate</Button>
 * <Button onClick={async () => upload(await cropper.getCroppedImage())}>Save</Button>
 * ```
 * @public
 */
export function createImageCropper(
  options: ImageCropperControllerOptions = {},
): ImageCropperController {
  const resizable = () => Boolean(access(options.resizable));
  const cropShape = () => access(options.cropShape) ?? "rectangle";
  const aspectRatio = () => (cropShape() === "circle" ? 1 : access(options.aspectRatio));
  const minZoom = () => access(options.minZoom) ?? 1;
  const maxZoom = () => access(options.maxZoom) ?? 5;
  const zoomStep = () => access(options.zoomStep) ?? 0.1;
  const first = untrack(() => ({
    zoom: options.defaultZoom ?? 1,
    rotation: options.defaultRotation ?? 0,
    flip: wholeFlip(options.defaultFlip),
  }));

  let calls: { readonly isHeld: boolean; readonly call: () => void }[] = [];
  const tell = (isHeld: Accessor<boolean>, call: () => void) => {
    calls.push({ isHeld: untrack(isHeld), call });
  };
  const [zoom, writeZoom, zoomIsHeld] = createUncontrolled<number>({
    value: () => access(options.zoom),
    finalValue: first.zoom,
    onChange: (next) => tell(zoomIsHeld, () => options.onZoomChange?.(next)),
  });
  const [rotation, writeRotation, rotationIsHeld] = createUncontrolled<number>({
    value: () => access(options.rotation),
    finalValue: first.rotation,
    onChange: (next) => tell(rotationIsHeld, () => options.onRotationChange?.(next)),
  });
  const givenFlip = createMemo(
    () => {
      const given = access(options.flip);
      return given === undefined ? undefined : wholeFlip(given);
    },
    { equals: (a, b) => a === b || (a !== undefined && b !== undefined && isSameFlip(a, b)) },
  );
  const [flip, writeFlip, flipIsHeld] = createUncontrolled<ResolvedImageCropperFlip>({
    value: givenFlip,
    finalValue: first.flip,
    onChange: (next) => tell(flipIsHeld, () => options.onFlipChange?.(next)),
  });

  const [place, setPlace] = createSignal<CropPlace>(firstPlace, { ownedWrite: true });
  const [window, setWindow] = createSignal<CropWindow>(wholeWindow, { ownedWrite: true });
  const [loaded, setLoaded] = createSignal<LoadedImage | undefined>(undefined, {
    ownedWrite: true,
  });
  const [measured, setMeasured] = createSignal<{ readonly size: () => ImageCropperSize }>(
    { size: () => noSize },
    { ownedWrite: true },
  );

  const view = createMemo<ImageCropperSize>((last = noSize) => {
    const { width, height } = measured().size();
    const isSame = width === last.width && height === last.height;
    return width > 0 && height > 0 && !isSame ? { width, height } : last;
  });
  const image = createMemo(() => {
    const given = loaded();
    return given?.isWanted() ? given : undefined;
  });
  const sceneOf = (
    natural: ImageCropperSize,
    now: Pick<CropScene, "zoom" | "rotation" | "offset">,
    frame: CropWindow,
  ): CropScene => ({
    ...now,
    natural: { width: natural.width, height: natural.height },
    view: view(),
    aspectRatio: aspectRatio(),
    window: resizable() ? frame : undefined,
  });
  const mediaWidthOf = (natural: ImageCropperSize | undefined) =>
    (natural && shownSize(natural, view())?.width) ?? 0;
  const kept = createMemo<KeptPlace>((last) => {
    const natural = image();
    const now = { zoom: zoom(), rotation: rotation() };
    return keptPlace(last, place(), {
      zoom: now.zoom,
      mediaWidth: mediaWidthOf(natural),
      hold: (offset) =>
        (natural && layoutOf(sceneOf(natural, { ...now, offset }, window()))?.offset) ?? offset,
    });
  });
  const shown = createMemo(() => {
    const natural = image();
    if (natural === undefined) return undefined;
    const now = { zoom: zoom(), rotation: rotation(), offset: kept().offset };
    const scene = sceneOf(natural, now, window());
    const layout = layoutOf(scene);
    return layout && { image: natural, layout, data: cropDataOf(scene, layout) };
  });

  const told: { last?: { readonly image: LoadedImage; readonly data: ImageCropperCropData } } = {};
  createEffect(shown, (crop) => {
    if (crop === undefined) return;
    const { last } = told;
    if (last && isSameImage(last.image, crop.image) && isSameCrop(last.data, crop.data)) return;
    told.last = crop;
    untrack(() => options.onCropChange?.(crop.data));
  });

  const now = <T>(read: Accessor<T>): T => untrack(() => latest(read));
  const zooms = createAskedValue(zoom, writeZoom);
  const rotations = createAskedValue(rotation, writeRotation);
  const flips = createAskedValue(flip, writeFlip);
  const windows = createAskedValue(window, setWindow);
  const offsets = createAskedValue(
    () => kept().offset,
    () => undefined,
  );
  const { now: getZoom } = zooms;
  const { now: getRotation } = rotations;
  const { now: getFlip } = flips;
  const { now: getOffset } = offsets;
  const moveTo = (offset: ImageCropperPoint, next: CropPlace) => {
    offsets.ask(offset);
    setPlace(next);
  };
  let isUserEvent = false;
  const tellAll = () => {
    const due = calls;
    calls = [];
    if (isUserEvent && due.length > 0 && !due.some(({ isHeld }) => isHeld)) {
      isUserEvent = false;
      flush();
    }
    for (const { call } of due) call();
  };
  const sceneNow = (offset = getOffset()): CropScene | undefined => {
    const natural = now(image);
    const state = { zoom: getZoom(), rotation: getRotation(), offset };
    return natural && untrack(() => sceneOf(natural, state, windows.now()));
  };
  const layoutNow = (offset?: ImageCropperPoint) => {
    const scene = sceneNow(offset);
    const layout = scene && layoutOf(scene);
    return scene && layout && { scene, layout };
  };

  const zoomWithin = (next: number) => untrack(() => zoomAsked(next, minZoom(), maxZoom()));
  const setZoom = (next: number) => {
    const value = zoomWithin(next);
    if (value === undefined) return;
    zooms.ask(value);
    tellAll();
  };
  const setRotation = (next: number) => {
    if (!Number.isFinite(next)) return;
    rotations.ask(next);
    tellAll();
  };
  const setFlip = (next: ResolvedImageCropperFlip) => {
    flips.ask(next);
    tellAll();
  };
  const setCrop = (next: ImageCropperPoint) => {
    const live = layoutNow({ x: next.x, y: next.y });
    const at = live?.layout.offset ?? { x: next.x, y: next.y };
    moveTo(at, { at, mediaWidth: live?.layout.media.width ?? 0 });
  };
  const reset = () => {
    moveTo(centered, { ...firstPlace });
    windows.ask(wholeWindow);
    zooms.ask(first.zoom);
    rotations.ask(first.rotation);
    if (!isSameFlip(first.flip, getFlip())) flips.ask(first.flip);
    tellAll();
  };
  const changeWindow = (change: (scene: CropScene, layout: CropLayout) => CropWindow) => {
    const live = layoutNow();
    if (live === undefined || live.scene.window === undefined) return;
    windows.ask(change(live.scene, live.layout));
  };

  const getCropData = () => {
    const live = layoutNow();
    return live ? cropDataOf(live.scene, live.layout).pixels : null;
  };
  function getCroppedImage(given: DataUrlOptions): Promise<string>;
  function getCroppedImage(given?: BlobOptions): Promise<Blob>;
  function getCroppedImage(given?: GetCroppedImageOptions): Promise<Blob | string>;
  async function getCroppedImage(given: GetCroppedImageOptions = {}): Promise<Blob | string> {
    const area = getCropData();
    const element = now(image)?.element;
    if (area === null || element === undefined) {
      throw new Error("ImageCropper: image is not loaded yet");
    }
    return exportedImage(
      { image: element, area, flip: getFlip(), cropShape: untrack(cropShape) },
      given,
    );
  }

  let previous: LoadedImage | undefined;
  const controller: ImageCropperController = {
    resizable,
    zoom,
    rotation,
    flip,
    crop: () => shown()?.layout.offset ?? kept().offset,
    cropSize: () => shown()?.layout.size ?? null,
    getZoom,
    getRotation,
    getFlip,
    getCrop: () => layoutNow()?.layout.offset ?? getOffset(),
    getCropSize: () => layoutNow()?.layout.size ?? null,
    aspectRatio,
    cropShape,
    minZoom,
    maxZoom,
    zoomStep,
    setZoom,
    zoomBy: (delta) => setZoom(getZoom() + delta),
    setRotation,
    rotateBy: (degrees) => setRotation(getRotation() + degrees),
    flipHorizontal: () => setFlip({ ...getFlip(), horizontal: !getFlip().horizontal }),
    flipVertical: () => setFlip({ ...getFlip(), vertical: !getFlip().vertical }),
    setCrop,
    reset,
    getCropData,
    getCroppedImage,
  };

  wirings.set(controller, {
    layout: () => shown()?.layout,
    handles: (event, act) => {
      isUserEvent = event.isTrusted;
      try {
        return act();
      } finally {
        isUserEvent = false;
      }
    },
    measures: (size) => setMeasured({ size }),
    loads: (element, isWanted) => {
      const { naturalWidth: width, naturalHeight: height } = element;
      if (width === 0 || height === 0) {
        setLoaded(undefined);
        return;
      }
      const source = element.currentSrc || element.src;
      const next: LoadedImage = { element, isWanted, source, width, height };
      const isAnother = previous !== undefined && !isSameImage(previous, next);
      previous = next;
      setLoaded(next);
      if (isAnother) reset();
    },
    unloads: (element) => setLoaded((given) => (given?.element === element ? undefined : given)),
    moveImage: ({ x, y }) => {
      const from = controller.getCrop();
      setCrop({ x: from.x + x, y: from.y + y });
    },
    moveWindow: (by) => changeWindow((scene, layout) => movedWindow(scene, layout, by)),
    resizeWindow: (corner, width) =>
      changeWindow((scene, layout) => resizedWindow(scene, layout, corner, width)),
    wheel: (turned) => {
      const from = getZoom();
      const step = untrack(zoomStep);
      const next = zoomWithin(from - (turned / 100) * step);
      if (next === undefined || next === from) return false;
      setZoom(next);
      return true;
    },
    anchorAt: (middle) => anchorOf(middle, controller.getCrop(), getZoom()),
    pinch: (next, middle, anchor) => {
      const value = zoomWithin(next) ?? getZoom();
      moveTo(offsetAt(middle, anchor, value), { middle, anchor });
      setZoom(value);
    },
  });
  return controller;
}
