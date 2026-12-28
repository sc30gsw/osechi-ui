import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";
import { GivenOr } from "#/src/given-or.tsx";
import { useImageCropper } from "#/src/image-cropper-context.ts";
import {
  FlipHorizontalIcon,
  FlipVerticalIcon,
  ResetIcon,
  RotateIcon,
} from "#/src/image-cropper-icons.tsx";
import { toMillionths } from "#/src/image-cropper-geometry.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { IconButton } from "#/src/IconButton.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isUnstyled } from "#/src/part-sources.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    gap: tokens["--osechi-spacing-sm"],
  },
  zoomSlider: {
    accentColor: focusRing.color,
    borderRadius: tokens["--osechi-radius-sm"],
    cursor: { default: null, ":disabled": "not-allowed" },
    flexGrow: 1,
    height: targetSize.minimum,
    margin: 0,
    minWidth: 0,
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
  },
});

export type ImageCropperControlsProps = ElementProps<
  "div",
  typeof styles,
  {
    /** In place of the buttons that rotate, flip and reset, and of the zoom slider. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ImageCropperControlsProps>("ImageCropperControls")({});

const quarterTurnBack = -90;

const roundingRoom = 1e-6;

function sliderEnd(min: number, max: number, step: number): number {
  const steps = toMillionths((max - min) / step);
  const isExact = steps % 1 === 0 && toMillionths(step) === step;
  if (isExact || !(steps > 0 && Number.isFinite(steps))) return max;
  return toMillionths(min + Math.ceil(steps) * step + roundingRoom);
}

type ActionProps = {
  readonly name: string;
  readonly disabled: boolean;
  readonly press: () => void;
  readonly children: JSX.Element;
};

function Action(props: ActionProps) {
  const { wiring } = useImageCropper("ImageCropper.Controls");
  return (
    <IconButton
      variant="default"
      disabled={props.disabled}
      onClick={(event) => wiring.handles(event, props.press)}
      aria-label={props.name}
    >
      {props.children}
    </IconButton>
  );
}

export function ImageCropperControls(rawProps: ImageCropperControlsProps) {
  const props = withDefaults(defaults, rawProps);
  const context = useImageCropper("ImageCropper.Controls");
  const { controller, disabled, wiring } = context;
  const carried = context.carried({ root: "controls", zoomSlider: "zoomSlider" });
  const { root, part } = createParts("ImageCropperControls", styles, props, {
    keep: ["children"],
    carried,
  });
  const unstyled = () => isUnstyled(props, carried);
  const zoomSlider = part("zoomSlider");
  const end = () => sliderEnd(controller.minZoom(), controller.maxZoom(), controller.zoomStep());
  const placeOf = (zoom: number) => (zoom >= controller.maxZoom() ? end() : zoom);
  const zoomTo = (slider: HTMLInputElement) => {
    controller.setZoom(slider.valueAsNumber);
    queueMicrotask(() => (slider.value = String(untrack(() => placeOf(controller.getZoom())))));
  };
  return (
    <div {...root}>
      <GivenOr given={props.children}>
        <Action
          name="Rotate"
          disabled={disabled()}
          press={() => controller.rotateBy(quarterTurnBack)}
        >
          <RotateIcon unstyled={unstyled()} />
        </Action>
        <Action name="Flip horizontal" disabled={disabled()} press={controller.flipHorizontal}>
          <FlipHorizontalIcon unstyled={unstyled()} />
        </Action>
        <Action name="Flip vertical" disabled={disabled()} press={controller.flipVertical}>
          <FlipVerticalIcon unstyled={unstyled()} />
        </Action>
        <input
          {...zoomSlider}
          type="range"
          aria-label="Zoom"
          aria-valuetext={`${controller.zoom().toFixed(1)}×`}
          min={controller.minZoom()}
          max={end()}
          step={controller.zoomStep()}
          value={placeOf(controller.zoom())}
          disabled={disabled()}
          onInput={(event) => wiring.handles(event, () => zoomTo(event.currentTarget))}
        />
        <Action name="Reset" disabled={disabled()} press={controller.reset}>
          <ResetIcon unstyled={unstyled()} />
        </Action>
      </GivenOr>
    </div>
  );
}

ImageCropperControls.classes = {
  root: stableClass("ImageCropperControls", "root"),
  zoomSlider: stableClass("ImageCropperControls", "zoomSlider"),
};
ImageCropperControls.extend = extend<ImageCropperControlsProps>;
ImageCropperControls.withProps = withProps(ImageCropperControls);
