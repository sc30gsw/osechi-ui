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
import { stableClass } from "#/src/stable-class.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const vertical = '[data-orientation="vertical"]';
const horizontal = '[data-orientation="horizontal"]';
const first = '[data-position="1"]';
const second = '[data-position="2"]';
const oneThird = "33.333%";
const twoThirds = "66.666%";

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
    touchAction: "none",
    userSelect: "none",
    width: "100%",
  },
  overlay: {
    borderRadius: {
      default: 0,
      '[data-shape="circle"]': "50%",
    },
    boxShadow:
      "inset 0 0 0 1px rgba(255, 255, 255, 0.8), 0 0 0 624.9375rem var(--image-cropper-overlay-color, rgba(0, 0, 0, 0.5))",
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
    height: { default: null, [vertical]: "100%", [horizontal]: "1px" },
    left: {
      default: null,
      [`${vertical}${first}`]: oneThird,
      [`${vertical}${second}`]: twoThirds,
      [horizontal]: 0,
    },
    position: "absolute",
    top: {
      default: null,
      [`${horizontal}${first}`]: oneThird,
      [`${horizontal}${second}`]: twoThirds,
      [vertical]: 0,
    },
    width: { default: null, [vertical]: "1px", [horizontal]: "100%" },
  },
  resizeHandle: {
    bottom: { default: null, '[data-corner^="bottom"]': 0 },
    cursor: {
      default: "nwse-resize",
      ':is([data-corner="top-right"], [data-corner="bottom-left"])': "nesw-resize",
    },
    height: `min(${targetSize.minimum}, 50%)`,
    left: { default: null, '[data-corner$="left"]': 0 },
    pointerEvents: "auto",
    position: "absolute",
    right: { default: null, '[data-corner$="right"]': 0 },
    top: { default: null, '[data-corner^="top"]': 0 },
    width: `min(${targetSize.minimum}, 50%)`,
    "::after": {
      boxShadow: {
        default: "inset 0.1875rem 0.1875rem white",
        '[data-corner="top-right"]': "inset -0.1875rem 0.1875rem white",
        '[data-corner="bottom-left"]': "inset 0.1875rem -0.1875rem white",
        '[data-corner="bottom-right"]': "inset -0.1875rem -0.1875rem white",
      },
      content: "''",
      filter: "drop-shadow(0 0 1px black)",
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

const lines = [
  { orientation: "vertical", position: 1 },
  { orientation: "vertical", position: 2 },
  { orientation: "horizontal", position: 1 },
  { orientation: "horizontal", position: 2 },
] as const;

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
      role={props.role ?? "group"}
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
              {({ orientation, position }) => {
                const line = part("gridLine");
                return <span {...line} data-orientation={orientation} data-position={position} />;
              }}
            </For>
          </div>
        </Show>
        <Show when={isResizable()}>
          <For each={corners}>
            {(corner) => {
              const handle = part("resizeHandle");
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
