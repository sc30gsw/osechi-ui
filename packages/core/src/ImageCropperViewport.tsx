import { createElementSize, createEventListener } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { For, onSettled, Show, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { corners, createCropperGesture } from "#/src/create-cropper-gesture.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { useImageCropper } from "#/src/image-cropper-context.ts";
import { takesKey } from "#/src/image-cropper-keys.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { scaled } from "#/src/scale.ts";
import { stableClass } from "#/src/stable-class.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    aspectRatio: "1",
    backgroundColor: "black",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]})`,
    boxSizing: "border-box",
    cursor: {
      default: "grab",
      "[data-disabled]": "default",
      "[data-active]": "grabbing",
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflow: "hidden",
    position: "relative",
    touchAction: { default: "none", "[data-disabled]": "auto" },
    userSelect: "none",
    width: "100%",
  },
  overlay: {
    borderRadius: {
      default: 0,
      '[data-shape="circle"]': "50%",
    },
    boxShadow:
      "inset 0 0 0 0.0625rem rgba(255, 255, 255, 0.8), 0 0 0 624.9375rem var(--image-cropper-overlay-color, rgba(0, 0, 0, 0.5))",
    boxSizing: "border-box",
    cursor: {
      default: null,
      "[data-resizable]": "move",
    },
    left: "50%",
    pointerEvents: {
      default: "none",
      "[data-resizable]": "auto",
    },
    position: "absolute",
    top: "50%",
    transform: "translate(-50%, -50%)",
  },
  grid: {
    inset: 0,
    position: "absolute",
  },
  gridLine: {
    backgroundColor: "rgba(255, 255, 255, 0.4)",
    inset: "var(--image-cropper-place)",
    minHeight: "0.0625rem",
    minWidth: "0.0625rem",
    position: "absolute",
  },
  resizeHandle: {
    cursor: "var(--image-cropper-cursor)",
    height: `min(${targetSize.minimum}, 50%)`,
    inset: "var(--image-cropper-place)",
    pointerEvents: "auto",
    position: "absolute",
    width: `min(${targetSize.minimum}, 50%)`,
    "::after": {
      boxShadow: "var(--image-cropper-mark)",
      content: "''",
      filter: "drop-shadow(0 0 0.0625rem black)",
      inset: "0.3125rem",
      position: "absolute",
    },
  },
});

export type ImageCropperViewportProps = ElementProps<
  "div",
  typeof styles,
  {
    /** `ImageCropper.Image`, and anything to draw over it, under the window. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ImageCropperViewportProps>("ImageCropperViewport")({});

const oneThird = "33.333%";
const twoThirds = "66.666%";

const lines = [
  { orientation: "vertical", position: 1, inset: `0 auto 0 ${oneThird}` },
  { orientation: "vertical", position: 2, inset: `0 auto 0 ${twoThirds}` },
  { orientation: "horizontal", position: 1, inset: `${oneThird} 0 auto` },
  { orientation: "horizontal", position: 2, inset: `${twoThirds} 0 auto` },
] as const;

const cornerStyles = {
  "top-left": {
    "--image-cropper-place": "0 auto auto 0",
    "--image-cropper-cursor": "nwse-resize",
    "--image-cropper-mark": scaled("inset 0.1875rem 0.1875rem white"),
  },
  "top-right": {
    "--image-cropper-place": "0 0 auto auto",
    "--image-cropper-cursor": "nesw-resize",
    "--image-cropper-mark": scaled("inset -0.1875rem 0.1875rem white"),
  },
  "bottom-left": {
    "--image-cropper-place": "auto auto 0 0",
    "--image-cropper-cursor": "nesw-resize",
    "--image-cropper-mark": scaled("inset 0.1875rem -0.1875rem white"),
  },
  "bottom-right": {
    "--image-cropper-place": "auto 0 0 auto",
    "--image-cropper-cursor": "nwse-resize",
    "--image-cropper-mark": scaled("inset -0.1875rem -0.1875rem white"),
  },
} satisfies Readonly<Record<(typeof corners)[number], JSX.CSSProperties>>;

export function ImageCropperViewport(rawProps: ImageCropperViewportProps) {
  const props = withDefaults(defaults, rawProps);
  const context = useImageCropper("ImageCropper.Viewport");
  const { controller, disabled, wiring } = context;
  const measured = createElementSize<HTMLDivElement>();
  onSettled(() => {
    wiring.measures(() => ({ width: measured.width(), height: measured.height() }));
  });
  let overlay: HTMLElement | undefined;
  const gesture = createCropperGesture({
    controller,
    wiring,
    disabled,
    src: context.src,
    overlay: () => overlay,
  });
  const wheels = createEventListener<"wheel", HTMLDivElement>(
    "wheel",
    (event) => {
      if (untrack(disabled)) return;
      if (wiring.handles(event, () => wiring.wheel(event.deltaY))) event.preventDefault();
    },
    { passive: false },
  );
  const isResizable = () => controller.resizable() && !disabled();
  const { root, part } = createParts("ImageCropperViewport", styles, props, {
    keep: [
      "children",
      "onPointerDown",
      "onPointerMove",
      "onPointerUp",
      "onPointerCancel",
      "onLostPointerCapture",
      "onKeyDown",
    ],
    carried: context.carried({
      root: "viewport",
      overlay: "overlay",
      grid: "grid",
      gridLine: "gridLine",
      resizeHandle: "resizeHandle",
    }),
    fallback: {
      role: () => "group" as const,
      "aria-label": () => "Image cropper",
      "aria-disabled": () => (disabled() ? "true" : undefined),
      "aria-keyshortcuts": () => (isResizable() ? "[ ]" : undefined),
    },
    keptStyle: () => {
      const ratio = controller.aspectRatio();
      return ratio ? { "aspect-ratio": String(ratio) } : {};
    },
    mod: () => ({ active: gesture.active(), disabled: disabled() }),
  });
  const windowStyle = () => {
    const layout = wiring.layout();
    if (layout === undefined) return { display: "none" };
    const { center, size } = layout;
    return {
      width: `${size.width}px`,
      height: `${size.height}px`,
      ...(controller.resizable() && {
        left: `calc(50% + ${center.x}px)`,
        top: `calc(50% + ${center.y}px)`,
      }),
    };
  };
  return (
    <div
      {...root}
      ref={[measured.ref, wheels]}
      tabindex={props.tabindex ?? (disabled() ? undefined : 0)}
      onPointerDown={(event) => {
        callHandler(props.onPointerDown, event);
        gesture.onPointerDown(event);
      }}
      onPointerMove={(event) => {
        callHandler(props.onPointerMove, event);
        wiring.handles(event, () => gesture.onPointerMove(event));
      }}
      onPointerUp={(event) => {
        callHandler(props.onPointerUp, event);
        wiring.handles(event, () => gesture.onPointerUp(event));
      }}
      onPointerCancel={(event) => {
        callHandler(props.onPointerCancel, event);
        gesture.onPointerCancel(event);
      }}
      onLostPointerCapture={(event) => {
        callHandler(props.onLostPointerCapture, event);
        gesture.onLostPointerCapture(event);
      }}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        if (disabled()) return;
        if (wiring.handles(event, () => takesKey(context, event))) event.preventDefault();
      }}
    >
      {props.children}
      <div
        {...part("overlay", () => ({ style: windowStyle() }))}
        ref={(element) => (overlay = element)}
        data-shape={controller.cropShape()}
        data-resizable={isResizable() ? "" : undefined}
      >
        <Show when={context.withGrid()}>
          <div {...part("grid")} aria-hidden="true">
            <For each={lines}>
              {({ orientation, position, inset }) => {
                const line = part("gridLine", () => ({
                  style: { "--image-cropper-place": inset },
                }));
                return <span {...line} data-orientation={orientation} data-position={position} />;
              }}
            </For>
          </div>
        </Show>
        <Show when={isResizable()}>
          <For each={corners}>
            {(corner) => {
              const handle = part("resizeHandle", () => ({
                style: cornerStyles[corner],
              }));
              return <span {...handle} data-corner={corner} aria-hidden="true" />;
            }}
          </For>
        </Show>
      </div>
    </div>
  );
}

ImageCropperViewport.classes = {
  root: stableClass("ImageCropperViewport", "root"),
  overlay: stableClass("ImageCropperViewport", "overlay"),
  grid: stableClass("ImageCropperViewport", "grid"),
  gridLine: stableClass("ImageCropperViewport", "gridLine"),
  resizeHandle: stableClass("ImageCropperViewport", "resizeHandle"),
};
ImageCropperViewport.extend = extend<ImageCropperViewportProps>;
ImageCropperViewport.withProps = withProps(ImageCropperViewport);
