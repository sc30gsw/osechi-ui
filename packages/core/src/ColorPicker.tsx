import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { CheckIcon } from "#/src/check-icon.tsx";
import { createColorArea } from "#/src/color-area.ts";
import { colorForAgent } from "#/src/color-for-agent.ts";
import { luminance } from "#/src/color-functions.ts";
import {
  alphaChannel,
  alphaOverlays,
  fullColor,
  hueChannel,
  hueOverlays,
  hueThumb,
} from "#/src/color-channels.ts";
import { nestedSliderLook } from "#/src/color-slider-look.ts";
import { colorSliderRings, ColorSliderTrack, createColorSlider } from "#/src/color-slider.tsx";
import { type ColorFormat, convertHsvaTo, hasOpacity, readColor } from "#/src/color-values.ts";
import { colorPickerVariables } from "#/src/ColorPicker.variables.ts";
import { ColorSwatch } from "#/src/ColorSwatch.tsx";
import { isWritableValue } from "#/src/css-syntax.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import type { HiddenInputProps } from "#/src/input-field-props.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createPickedColor, isSameColor } from "#/src/picked-color.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const isChosen = "[data-chosen]";

const own = stylex.create({
  root: {
    "--cp-body-spacing": tokens["--osechi-spacing-sm"],
    "--cp-preview-size": {
      default: "2.625rem",
      '[data-size="xs"]': "1.625rem",
      '[data-size="sm"]': "2.125rem",
      '[data-size="lg"]': "3.125rem",
      '[data-size="xl"]': "3.375rem",
    },
    "--cp-saturation-height": {
      default: "7.5rem",
      '[data-size="xs"]': "6.25rem",
      '[data-size="sm"]': "6.875rem",
      '[data-size="lg"]': "8.75rem",
      '[data-size="xl"]': "10rem",
    },
    "--cp-swatch-size": "10%",
    "--cp-width": {
      default: "15rem",
      '[data-size="xs"]': "11.25rem",
      '[data-size="sm"]': "12.5rem",
      '[data-size="lg"]': "17.5rem",
      '[data-size="xl"]': "20rem",
    },
    boxSizing: "content-box",
    padding: "0.0625rem",
    width: { default: "var(--cp-width)", "[data-full-width]": "calc(100% - 0.125rem)" },
  },
  saturation: {
    "--color-slider-cap": "calc(var(--cp-thumb-size) / 2 + 0.0625rem)",
    "--color-slider-outline": { default: "none", ":focus-visible": "solid" },
    WebkitTapHighlightColor: "transparent",
    cursor: tokens["--osechi-cursor-type"],
    height: "var(--cp-saturation-height)",
    margin: "calc(var(--cp-thumb-size) / 2)",
    outlineStyle: "none",
    outlineWidth: focusRing.width,
    position: "relative",
    touchAction: "none",
    userSelect: "none",
  },
  saturationOverlay: {
    backgroundImage: {
      default:
        "linear-gradient(0deg, #000, transparent), linear-gradient(90deg, #fff, transparent)",
    },
    backgroundColor: "var(--color-picker-hue)",
    borderRadius: `var(--cp-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-lg"]}))`,
    boxShadow: "inset 0 0 0 0.0625rem rgba(0, 0, 0, 0.1)",
    forcedColorAdjust: "none",
    inset: "calc(var(--color-slider-cap) * -1)",
    position: "absolute",
  },
  body: { alignItems: "center", display: "flex", paddingTop: "calc(var(--cp-body-spacing) / 2)" },
  sliders: {
    flexGrow: 1,
    marginInlineEnd: { default: tokens["--osechi-spacing-xs"], ":only-child": 0 },
  },
  slider: {},
  sliderOverlay: {},
  thumb: {},
  preview: { aspectRatio: "1", flex: "0 0 var(--cp-preview-size)" },
  swatches: {
    display: "flex",
    flexWrap: "wrap",
    marginInline: "-0.125rem",
    marginTop: { default: "0.3125rem", ":only-child": 0 },
  },
  swatch: {
    aspectRatio: "1",
    color: "var(--color-picker-tick, inherit)",
    flex: "0 0 calc(var(--cp-swatch-size) - 0.25rem)",
    margin: "0.125rem",
    scale: { default: null, [isChosen]: "0.77" },
    "::before": {
      borderColor: `var(--color-picker-swatch, ${tokens["--osechi-color-text"]})`,
      borderRadius: "calc(var(--cs-radius) + 15%)",
      borderStyle: "solid",
      borderWidth: "0.15rem",
      content: { default: "none", [isChosen]: '""' },
      inset: "-15%",
      position: "absolute",
    },
  },
});

const styles = withSharedLook(nestedSliderLook, own);

type ColorPickerSize = "xs" | "sm" | "md" | "lg" | "xl" | (string & {});

export type ColorPickerProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The colour as text, any that `parseColor` reads. One it cannot read leaves the picker at the last colour. A change the app does not take is undone. */
    value?: string;
    /** The colour at the start when no `value` is given, white unless given. */
    defaultValue?: string;
    /** Called with the colour the user moves to, in `format`, and with the text of a swatch as `swatches` gives it. */
    onChange?: (value: string) => void;
    /** Called with the colour in `format` when a drag ends, at each key a thumb takes, also one that leaves it at its end, and at a press of a swatch, whose text comes as it is when `parseColor` cannot read it. */
    onChangeEnd?: (value: string) => void;
    /** How the colour is written, `hex` unless given. `hexa`, `rgba` and `hsla` add a slider for the opacity and a preview. A change writes the colour again and calls `onChange`. */
    format?: ColorFormat;
    /** `false` leaves only the swatches. */
    withPicker?: boolean;
    /** Colours the user can choose with one press. */
    swatches?: readonly string[];
    /** How many swatches a row holds, 10 unless given. */
    swatchesPerRow?: number;
    /** Called with the colour in `format` when the user presses a swatch, or with its text when `parseColor` cannot read it. */
    onColorSwatchClick?: (color: string) => void;
    /** The width, and the sizes of the area, the thumbs and the preview, `md` unless given. Any other text only sets `data-size`. */
    size?: ColorPickerSize;
    /** Takes the width of the parent. */
    fullWidth?: boolean;
    /** The radius of the area, the tracks, the preview and the swatches: a key of the `radius` scale, a number of pixels or any CSS length. */
    radius?: VariableProp<typeof colorPickerVariables, "cp-radius">;
    /** `false` takes every part out of the tab order. Give it only where the keyboard has another way to the same value. */
    focusable?: boolean;
    /** The accessible name of the area of saturation and brightness. */
    saturationLabel?: string;
    /** The accessible name of the slider of the hue. */
    hueLabel?: string;
    /** The accessible name of the slider of the opacity. */
    alphaLabel?: string;
    /** The `name` of the hidden input that carries the value in a form. */
    name?: string;
    /** The props of the hidden input, over what the component gives it. It is there only with a `name`. */
    hiddenInputProps?: Omit<HiddenInputProps, "type">;
  }
>;

const leftToTheLook = () => undefined;

const defaults = defaultsOf<ColorPickerProps>(colorPickerVariables)({
  focusable: true,
  format: "hex",
  size: "md",
  swatchesPerRow: 10,
  withPicker: true,
});

export function ColorPicker(rawProps: ColorPickerProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(colorPickerVariables, styles, props, {
    keep: [
      "alphaLabel",
      "children",
      "defaultValue",
      "focusable",
      "format",
      "fullWidth",
      "hiddenInputProps",
      "hueLabel",
      "name",
      "onChange",
      "onChangeEnd",
      "onColorSwatchClick",
      "saturationLabel",
      "size",
      "swatches",
      "swatchesPerRow",
      "value",
      "withPicker",
    ],
    variables: {
      "cp-body-spacing": leftToTheLook,
      "cp-preview-size": leftToTheLook,
      "cp-saturation-height": leftToTheLook,
      "cp-thumb-size": leftToTheLook,
      "cp-width": leftToTheLook,
      "cp-radius": "radius",
      "cp-swatch-size": () => `${100 / props.swatchesPerRow}%`,
    },
    mod: () => [sizeMod(props.size), { "full-width": props.fullWidth }],
    ring: colorSliderRings,
    drawnByComponents: ["preview", "swatch"],
  });
  const picked = createPickedColor({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    format: () => props.format,
    onChange: (text) => props.onChange?.(text),
  });
  const hasAlpha = () => hasOpacity(props.format);
  const area = createColorArea({
    color: picked.color,
    focusable: () => props.focusable,
    label: () => props.saturationLabel,
    onChange: picked.change,
    onChangeEnd: (place) => props.onChangeEnd?.(picked.textOf(place)),
  });
  const tellAgent = colorForAgent(picked, (text) => props.onChangeEnd?.(text));
  const channel = (name: "h" | "a") => ({
    get value() {
      return picked.color()[name];
    },
    get focusable() {
      return props.focusable;
    },
    onChange: (to: number) => picked.change({ [name]: to }),
    onChangeEnd: (to: number) => props.onChangeEnd?.(picked.textOf({ [name]: to })),
  });
  const hue = createColorSlider({ props: channel("h"), ...hueChannel });
  const alpha = createColorSlider({ props: channel("a"), ...alphaChannel });
  const chooseSwatch = (color: string) => {
    const read = readColor(color);
    const text = read === undefined ? color : convertHsvaTo(props.format, read);
    picked.setValue(color);
    props.onColorSwatchClick?.(text);
    props.onChangeEnd?.(text);
  };
  const isChosenSwatch = (color: string) => {
    const read = readColor(color);
    return read === undefined
      ? color === picked.value()
      : readColor(picked.value()) !== undefined && isSameColor(read, picked.color());
  };
  const saturationOverlay = part("saturationOverlay", () => ({
    style: { "--color-picker-hue": fullColor(picked.color().h) },
  }));
  const areaThumb = part("thumb", () => ({
    style: {
      "--color-slider-at": `${picked.color().s}%`,
      "--color-slider-down": `${100 - picked.color().v}%`,
      "background-color": convertHsvaTo("hex", picked.color()),
    },
  }));
  return (
    <div {...root}>
      <Show when={props.name}>
        <input type="hidden" name={props.name} value={picked.value()} {...props.hiddenInputProps} />
      </Show>
      <Show when={props.withPicker}>
        <div
          {...part("saturation")}
          {...area.attributes}
          ref={[area.ref, tellAgent ?? []]}
          onKeyDown={area.onKeyDown}
        >
          <div {...saturationOverlay} />
          <div {...areaThumb} data-dragging={area.active() ? "" : undefined} />
        </div>
        <div {...part("body")}>
          <div {...part("sliders")}>
            <div
              {...part("slider")}
              {...hue.attributes}
              ref={hue.ref}
              onKeyDown={hue.onKeyDown}
              aria-label={props.hueLabel}
              data-hue=""
            >
              <ColorSliderTrack
                slider={hue}
                part={part}
                overlays={hueOverlays}
                thumbStyle={hueThumb}
              />
            </div>
            <Show when={hasAlpha()}>
              <div
                {...part("slider")}
                {...alpha.attributes}
                ref={alpha.ref}
                onKeyDown={alpha.onKeyDown}
                aria-label={props.alphaLabel}
                data-alpha=""
              >
                <ColorSliderTrack
                  slider={alpha}
                  part={part}
                  overlays={alphaOverlays(convertHsvaTo("hex", picked.color()))}
                />
              </div>
            </Show>
          </div>
          <Show when={hasAlpha()}>
            <ColorSwatch
              {...part("preview")}
              unstyled={props.unstyled}
              color={convertHsvaTo("rgba", picked.color())}
              size="auto"
              radius={`var(--cp-radius, ${tokens["--osechi-radius-md"]})`}
            />
          </Show>
        </div>
      </Show>
      <Show when={props.swatches}>
        <div {...part("swatches")}>
          <For each={props.swatches} keyed={false}>
            {(color) => (
              <ColorSwatch
                {...part("swatch", () => ({
                  ...buttonAttributes({ component: "button" }, undefined),
                  style: {
                    "--color-picker-swatch": isWritableValue(color()) ? color() : undefined,
                    "--color-picker-tick": luminance(color()) < 0.5 ? "white" : "black",
                  },
                }))}
                component="button"
                unstyled={props.unstyled}
                color={color()}
                size="auto"
                radius={`var(--cp-radius, ${tokens["--osechi-radius-sm"]})`}
                tabindex={props.focusable ? 0 : -1}
                aria-label={color()}
                data-chosen={isChosenSwatch(color()) ? "" : undefined}
                onClick={() => chooseSwatch(color())}
              >
                <Show when={isChosenSwatch(color())}>
                  <CheckIcon width="35%" height="35%" />
                </Show>
              </ColorSwatch>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

ColorPicker.classes = {
  root: stableClass("ColorPicker", "root"),
  preview: stableClass("ColorPicker", "preview"),
  body: stableClass("ColorPicker", "body"),
  sliders: stableClass("ColorPicker", "sliders"),
  slider: stableClass("ColorPicker", "slider"),
  sliderOverlay: stableClass("ColorPicker", "sliderOverlay"),
  thumb: stableClass("ColorPicker", "thumb"),
  saturation: stableClass("ColorPicker", "saturation"),
  saturationOverlay: stableClass("ColorPicker", "saturationOverlay"),
  swatches: stableClass("ColorPicker", "swatches"),
  swatch: stableClass("ColorPicker", "swatch"),
};
ColorPicker.extend = extend<ColorPickerProps>;
ColorPicker.withProps = withProps(ColorPicker);
