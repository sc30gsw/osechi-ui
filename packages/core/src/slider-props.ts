import type { ComponentProps, JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { everyKeyOf } from "#/src/every-key.ts";
import type { HiddenInputProps } from "#/src/input-field-props.ts";
import { isNamedSize } from "#/src/named-size.ts";
import type { SliderMark } from "#/src/slider-marks.tsx";
import type { SliderLabelTransition } from "#/src/slider-thumb.tsx";
import type { sliderVariables } from "#/src/Slider.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";
import type { TrackLook } from "#/src/track-look.ts";

type SliderSize = "xs" | "sm" | "md" | "lg" | "xl";

export type SliderSharedProps = {
  children?: never;
  /** The least value the user can reach. */
  min?: number;
  /** The greatest value the user can reach. The keys reach it even where `step` does not land on it. A drag goes to the step nearest to the pointer, and no further than this. */
  max?: number;
  /** The values the ends of the track stand for, `[min, max]` unless given. The user stays within both it and `min` to `max`. */
  domain?: [min: number, max: number];
  /** What an arrow key adds or takes away, and the grid a drag snaps to, counted from the start of the track. */
  step?: number;
  /** What Page Up, Page Down and an arrow key with Shift add or take away, ten steps unless given. */
  largeStep?: number;
  /** The decimals a value is rounded to. Unless given, as many as the most precise of `step`, `largeStep`, `min`, `max` and `domain` has. */
  precision?: number;
  /** Gives the value the label, `thumbValueText` and assistive technology get. `onChange` and `onChangeEnd` get the value before it. */
  scale?: (value: number) => number;
  /** Points drawn on the track. */
  marks?: readonly SliderMark[];
  /** Lets the user choose only the values of `marks` that are in reach, hidden ones too: a drag goes to the nearest, an arrow or Page key to the one beside it, and Home and End to the first and the last, short of the other thumb in a `RangeSlider`. */
  restrictToMarks?: boolean;
  /** `vertical` counts from the bottom up. The slider is then `12.5rem` high unless `h` is given. */
  orientation?: "horizontal" | "vertical";
  /** Keeps the user from changing the value and takes the slider out of the tab order. The form still sends the value: give `hiddenInputProps={{ disabled: true }}` to leave it out. A disabled `fieldset` around the slider keeps the user out too, hides what stands in the thumb, and leaves the value out of the form. */
  disabled?: boolean;
  /** The colour of the bar and the thumb, the theme's primary one unless given. */
  color?: OsechiColor;
  /** The theme's `autoContrast` unless given. On, the light part of the thumb is the one that meets its contrast on `color`: a palette's own text, or black or white for a shade or any other colour. `false` makes it the theme's white. */
  autoContrast?: boolean;
  /** `thick`, unless given, is a thick track with a long thumb inside it. `thin` is a thin track with a round thumb over it, and on a touch screen the area that takes a press is at least `2.75rem` thick. Every other prop works with both. */
  look?: TrackLook;
  /** The thumb: `default` is light with a ring in `color`, `filled` is `color` with a light ring, and `white` is white with no ring. With `look="thin"`, a thin grey line goes around `filled` and `white`. */
  variant?: "default" | "filled" | "white";
  /** The thickness of the track: a step, a number of pixels or any CSS length. */
  size?: VariableProp<typeof sliderVariables, "slider-size", SliderSize | number | (string & {})>;
  /** The corners of the track and the thumb, `xl` unless given, or a full circle with `look="thin"`. */
  radius?: VariableProp<typeof sliderVariables, "slider-radius">;
  /** The thickness of the thumb, a number of pixels or any CSS length. Unless given, that of the track, or `0.625rem` to `0.875rem` more with `look="thin"`. The thumb is 1.4 times as long, and as long as it is thick with `look="thin"`. */
  thumbSize?: VariableProp<typeof sliderVariables, "slider-thumb-size">;
  /** What assistive technology reads as the value, or a function that makes it from the scaled value. */
  thumbValueText?: string | ((value: number) => string);
  /** Shown beside a thumb while it has the focus, and beside every thumb during a drag and while the pointer is on the track: a function gets the scaled value. The scaled value unless given, and `null` shows none. */
  label?: JSX.Element | ((value: number) => JSX.Element);
  /** Shows the label at all times. */
  labelAlwaysOn?: boolean;
  /** Shows the label while the pointer is on the track. */
  showLabelOnHover?: boolean;
  /** The transition of the label, a `fade` of 0 milliseconds unless given. */
  labelTransitionProps?: SliderLabelTransition;
  /** The props of the hidden input, or of both, over what the component gives it. */
  hiddenInputProps?: Omit<HiddenInputProps, "type">;
};

export const sliderSharedKeys = everyKeyOf<SliderSharedProps>()([
  "autoContrast",
  "children",
  "color",
  "disabled",
  "domain",
  "hiddenInputProps",
  "label",
  "labelAlwaysOn",
  "labelTransitionProps",
  "largeStep",
  "look",
  "marks",
  "max",
  "min",
  "orientation",
  "precision",
  "radius",
  "restrictToMarks",
  "scale",
  "showLabelOnHover",
  "size",
  "step",
  "thumbSize",
  "thumbValueText",
  "variant",
] as const);

export const sliderRootKeys = [
  "aria-describedby",
  "aria-label",
  "aria-labelledby",
  "onKeyDown",
  "ref",
] as const;

export const sliderDefaults = {
  look: "thick",
  max: 100,
  min: 0,
  orientation: "horizontal",
  showLabelOnHover: true,
  size: "md",
  step: 1,
  variant: "default",
} as const;

export type SliderRootProps = SliderSharedProps &
  Required<Pick<SliderSharedProps, keyof typeof sliderDefaults>> &
  Pick<ComponentProps<"div">, (typeof sliderRootKeys)[number]>;

export const sliderPartsOf = (props: SliderRootProps) =>
  ({
    variables: {
      "slider-radius": "radius",
      "slider-size": () => (isNamedSize(props.size) ? undefined : props.size),
      "slider-thumb-size": "thumbSize",
    },
    mod: () => [
      sizeMod(props.size),
      { look: props.look, orientation: props.orientation, variant: props.variant },
    ],
    color: {
      filled: { color: "--slider-color", text: "--slider-contrast-color" },
      orPrimary: true,
      autoContrast: () => props.autoContrast,
    },
  }) as const;
