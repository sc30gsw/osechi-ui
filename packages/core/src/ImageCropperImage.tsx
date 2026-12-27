import * as stylex from "@stylexjs/stylex";
import { createMemo, flush, onSettled, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { wiringOf } from "#/src/create-image-cropper.ts";
import { useImageCropper } from "#/src/image-cropper-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    WebkitUserDrag: "none",
    inset: 0,
    margin: "auto",
    maxHeight: "none",
    maxWidth: "none",
    position: "absolute",
    transformOrigin: "center",
    userSelect: "none",
    willChange: "transform",
    height: "100%",
    width: "100%",
  },
});

export type ImageCropperImageProps = ElementProps<
  "img",
  typeof styles,
  {
    /** In place of the `ImageCropper`'s. */
    src?: string;
    /** Empty unless given. */
    alt?: string;
    /** Takes none: an `img` holds no content. */
    children?: never;
  }
>;

const defaults = defaultsOf<ImageCropperImageProps>("ImageCropperImage")({ alt: "" });

const toThousandths = (value: number) => Math.round(value * 1000) / 1000;

export function ImageCropperImage(rawProps: ImageCropperImageProps) {
  const props = withDefaults(defaults, rawProps);
  const context = useImageCropper("ImageCropper.Image");
  const { controller } = context;
  const wiring = wiringOf(controller);
  const src = createMemo(() => props.src ?? context.src());
  let image: HTMLImageElement | undefined;
  const loads = (element: HTMLImageElement) => {
    const loaded = untrack(src);
    wiring.loads(element, () => src() === loaded);
  };
  onSettled(() => {
    if (image?.complete && image.naturalWidth > 0) loads(image);
    return () => wiring.unloads(image);
  });
  const { root } = createParts("ImageCropperImage", styles, props, {
    keep: ["children", "src", "onLoad", "onError"],
    carried: context.carried({ root: "image" }),
    keptStyle: () => {
      const { x, y } = controller.crop();
      const { horizontal, vertical } = controller.flip();
      const zoom = controller.zoom();
      const media = wiring.layout()?.media;
      const scale = `${horizontal ? -zoom : zoom}, ${vertical ? -zoom : zoom}`;
      return {
        ...(media
          ? { width: `${media.width}px`, height: `${media.height}px` }
          : { visibility: "hidden" }),
        transform: `translate(${toThousandths(x)}px, ${toThousandths(y)}px) rotate(${controller.rotation()}deg) scale(${scale})`,
      };
    },
  });
  return (
    <img
      crossorigin={context.crossOrigin()}
      draggable="false"
      {...root}
      ref={[(element) => (image = element), untrack(() => root.ref) ?? []]}
      src={src()}
      onLoad={(event) => {
        loads(event.currentTarget);
        flush();
        callHandler(props.onLoad, event);
      }}
      onError={(event) => {
        wiring.unloads(event.currentTarget);
        callHandler(props.onError, event);
      }}
    />
  );
}

ImageCropperImage.classes = { root: stableClass("ImageCropperImage", "root") };
ImageCropperImage.extend = extend<ImageCropperImageProps>;
ImageCropperImage.withProps = withProps(ImageCropperImage);
