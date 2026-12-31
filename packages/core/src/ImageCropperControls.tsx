import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { GivenOr } from "#/src/given-or.tsx";
import { useImageCropper } from "#/src/image-cropper-context.ts";
import {
  FlipHorizontalIcon,
  FlipVerticalIcon,
  ResetIcon,
  RotateIcon,
} from "#/src/image-cropper-icons.tsx";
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
import { Slider } from "#/src/Slider.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    gap: tokens["--osechi-spacing-sm"],
  },
  zoomSlider: {
    flexGrow: 1,
    minWidth: 0,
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

const zoomText = (zoom: number) => `${zoom.toFixed(1)}×`;

const animationFrame = { isTrusted: true };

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
    drawnByComponents: ["zoomSlider"],
  });
  const unstyled = () => isUnstyled(props, carried);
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
        <Slider
          {...part("zoomSlider")}
          unstyled={unstyled()}
          thumbLabel="Zoom"
          thumbValueText={zoomText}
          label={zoomText}
          min={controller.minZoom()}
          max={controller.maxZoom()}
          step={controller.zoomStep()}
          value={controller.zoom()}
          onChange={(zoom) =>
            wiring.handles(window.event ?? animationFrame, () => controller.setZoom(zoom))
          }
          disabled={disabled()}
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
