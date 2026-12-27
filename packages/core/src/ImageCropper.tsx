import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { createImageCropper, type ImageCropperController } from "#/src/create-image-cropper.ts";
import { GivenOr } from "#/src/given-or.tsx";
import { ImageCropperContext, type ImageCropperPart } from "#/src/image-cropper-context.ts";
import type {
  ImageCropperCropData,
  ImageCropperCropShape,
  ImageCropperFlip,
  ResolvedImageCropperFlip,
} from "#/src/image-cropper-geometry.ts";
import { ImageCropperControls } from "#/src/ImageCropperControls.tsx";
import { ImageCropperImage } from "#/src/ImageCropperImage.tsx";
import { ImageCropperViewport } from "#/src/ImageCropperViewport.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--image-cropper-overlay-color": "rgba(0, 0, 0, 0.5)",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: tokens["--osechi-spacing-sm"],
    width: "100%",
  },
});

export type ImageCropperProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What `createImageCropper` returned, read once, for an app with controls of its own. The props that `createImageCropper` takes are then ignored here. */
    controller?: ImageCropperController;
    /** The address of the image: of a file the user chose, a `data:` one, or one on the network. */
    src?: string;
    /** `anonymous` lets the app draw the crop of an image from another site that allows it. */
    crossOrigin?: ComponentProps<"img">["crossorigin"];
    /** The width of the window over its height, such as `16 / 9`. That of the viewport unless given. */
    aspectRatio?: number;
    /** Lets the user move the window and drag its corners. The image then always fills the window, rotated or not. */
    resizable?: boolean;
    /** `circle` makes the window square and cuts a circle out of it. */
    cropShape?: ImageCropperCropShape;
    /** The zoom, for an app that holds it. */
    zoom?: number;
    /** The first zoom, and the one Reset goes back to. `1` unless given. */
    defaultZoom?: number;
    minZoom?: number;
    maxZoom?: number;
    /** How far one key press, or a wheel turn of 100 pixels, zooms. */
    zoomStep?: number;
    /** The rotation in degrees, for an app that holds it. */
    rotation?: number;
    /** The first rotation, and the one Reset goes back to. `0` unless given. */
    defaultRotation?: number;
    /** Which ways the image is mirrored, for an app that holds it. */
    flip?: ImageCropperFlip;
    /** The first flip, and the one Reset goes back to. */
    defaultFlip?: ImageCropperFlip;
    onZoomChange?: (zoom: number) => void;
    onRotationChange?: (rotation: number) => void;
    onFlipChange?: (flip: ResolvedImageCropperFlip) => void;
    /** Called with the cropped rectangle, in pixels of the image file and in percent, each time it changes, while the user drags too. */
    onCropChange?: (data: ImageCropperCropData) => void;
    /** Draws lines over the window that cut it in thirds. */
    withGrid?: boolean;
    /** Shows buttons that rotate, flip and reset the image, and a slider that zooms it, under the image. */
    withControls?: boolean;
    /** The image stays where it is, and the cropper takes no focus. */
    disabled?: boolean;
    /** A layout of `ImageCropper.Viewport`, `ImageCropper.Image` and `ImageCropper.Controls`, in place of the usual one. */
    children?: JSX.Element;
  },
  ImageCropperPart
>;

const defaults = defaultsOf<ImageCropperProps>("ImageCropper")({
  cropShape: "rectangle",
  minZoom: 1,
  maxZoom: 5,
  zoomStep: 0.1,
});

export function ImageCropper(rawProps: ImageCropperProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const controller =
    untrack(() => props.controller) ??
    createImageCropper({
      aspectRatio: () => props.aspectRatio,
      resizable: () => props.resizable,
      cropShape: () => props.cropShape,
      zoom: () => props.zoom,
      defaultZoom: untrack(() => props.defaultZoom),
      minZoom: () => props.minZoom,
      maxZoom: () => props.maxZoom,
      zoomStep: () => props.zoomStep,
      rotation: () => props.rotation,
      defaultRotation: untrack(() => props.defaultRotation),
      flip: () => props.flip,
      defaultFlip: untrack(() => props.defaultFlip),
      onZoomChange: (zoom) => props.onZoomChange?.(zoom),
      onRotationChange: (rotation) => props.onRotationChange?.(rotation),
      onFlipChange: (flip) => props.onFlipChange?.(flip),
      onCropChange: (data) => props.onCropChange?.(data),
    });
  const { root } = createParts("ImageCropper", styles, props, {
    keep: [
      "controller",
      "src",
      "crossOrigin",
      "aspectRatio",
      "resizable",
      "cropShape",
      "zoom",
      "defaultZoom",
      "minZoom",
      "maxZoom",
      "zoomStep",
      "rotation",
      "defaultRotation",
      "flip",
      "defaultFlip",
      "onZoomChange",
      "onRotationChange",
      "onFlipChange",
      "onCropChange",
      "withGrid",
      "withControls",
      "disabled",
      "children",
    ],
    mod: () => ({ disabled: props.disabled }),
  });
  return (
    <div {...root}>
      <ImageCropperContext
        value={{
          controller,
          src: () => props.src,
          crossOrigin: () => props.crossOrigin,
          withGrid: () => Boolean(props.withGrid),
          disabled: () => Boolean(props.disabled),
          carried: carrierOf("ImageCropper", props, theme, { passesUnstyled: true }),
        }}
      >
        <GivenOr given={props.children}>
          <ImageCropperViewport>
            <ImageCropperImage />
          </ImageCropperViewport>
          <Show when={props.withControls}>
            <ImageCropperControls />
          </Show>
        </GivenOr>
      </ImageCropperContext>
    </div>
  );
}

ImageCropper.classes = {
  root: stableClass("ImageCropper", "root"),
  viewport: stableClass("ImageCropper", "viewport"),
  image: stableClass("ImageCropper", "image"),
  overlay: stableClass("ImageCropper", "overlay"),
  resizeHandle: stableClass("ImageCropper", "resizeHandle"),
  grid: stableClass("ImageCropper", "grid"),
  gridLine: stableClass("ImageCropper", "gridLine"),
  controls: stableClass("ImageCropper", "controls"),
  zoomSlider: stableClass("ImageCropper", "zoomSlider"),
};
ImageCropper.Viewport = ImageCropperViewport;
ImageCropper.Image = ImageCropperImage;
ImageCropper.Controls = ImageCropperControls;
ImageCropper.extend = extend<ImageCropperProps>;
ImageCropper.withProps = withProps(ImageCropper);
