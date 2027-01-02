import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { JSX } from "@solidjs/web";
import { withSharedLook } from "#/src/shared-look.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { createSliderControl } from "#/src/slider-control.ts";
import { sliderLook } from "#/src/slider-look.ts";
import {
  sliderDefaults,
  sliderMod,
  sliderRootKeys,
  sliderRootOptions,
  type SliderSharedProps,
  sliderSharedKeys,
} from "#/src/slider-props.ts";
import { createSliderField, SliderThumb, type SliderThumbProps } from "#/src/slider-thumb.tsx";
import { SliderTrack } from "#/src/slider-track.tsx";
import { clampTo, valueAfter } from "#/src/slider-values.ts";
import { sliderVariables } from "#/src/Slider.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const own = stylex.create({
  root: {},
  trackContainer: {},
  track: {},
  bar: {},
  thumb: {},
  label: {},
  markWrapper: {},
  mark: {},
  markLabel: {},
});

const styles = withSharedLook(sliderLook, own);

export type SliderProps = ElementProps<
  "div",
  typeof styles,
  SliderSharedProps & {
    /** The value, held within `min` to `max`. A change the app does not take is undone. */
    value?: number;
    /** The value at the start when no `value` is given, the one nearest to 0 unless given. */
    defaultValue?: number;
    /** Called with the value the user moves to. With `value` given, a drag or a key that comes to the value it already has calls it too. */
    onChange?: (value: number) => void;
    /** Called with the value when a drag ends, after its last `onChange`, and at each key that moves the thumb, also when it is at the end already. */
    onChangeEnd?: (value: number) => void;
    /** Where the bar starts, so that it shows how far the value is from there. `inverted` takes its place. */
    startPointValue?: number;
    /** Fills the track after the thumb, not before it. */
    inverted?: boolean;
    /** Shown inside the thumb. */
    thumbChildren?: JSX.Element;
    /** The props of the thumb. An `onKeyDown` here runs before the component's own work, and `preventDefault` in it skips that work. A name, a description or a value text here counts only where no prop of the slider or `Input.Wrapper` gives one. */
    thumbProps?: SliderThumbProps;
    /** The accessible name of the thumb, over `aria-label`, `aria-labelledby` and the label of an `Input.Wrapper`. */
    thumbLabel?: string;
    /** The `name` of the hidden input that carries the scaled value in a form. */
    name?: string;
  }
>;

const defaults = defaultsOf<SliderProps>(sliderVariables)({ ...sliderDefaults });

const rootVariables = rootVariablesOf(sliderVariables, defaults, sliderRootOptions);

export function Slider(rawProps: SliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(sliderVariables, styles, props, {
    keep: [
      ...sliderSharedKeys,
      ...sliderRootKeys,
      "defaultValue",
      "inverted",
      "name",
      "onChange",
      "onChangeEnd",
      "startPointValue",
      "thumbChildren",
      "thumbLabel",
      "thumbProps",
      "value",
    ],
    ...rootVariables,
    mod: () => sliderMod(props),
  });
  const bounds = () => ({ from: props.min, to: props.max });
  const [held, setHeld] = createShownValue<number>({
    value: () => props.value,
    defaultValue: () =>
      props.defaultValue === undefined ? undefined : clampTo(props.defaultValue, bounds()),
    finalValue: () => clampTo(0, bounds()),
    onChange: (value) => props.onChange?.(value),
  });
  const value = () => clampTo(held(), bounds());
  const elements: { thumb?: HTMLDivElement } = {};
  const control = createSliderControl<number>(props, {
    draggedTo: (at) => at,
    movedBy: (move, ruler) => {
      elements.thumb?.focus();
      return valueAfter(value(), move, ruler);
    },
    onChange: setHeld,
    onChangeEnd: (to) => props.onChangeEnd?.(to),
  });
  const field = createSliderField(() => props.thumbProps);
  const filled = () => {
    const start = props.inverted ? undefined : props.startPointValue;
    return start === undefined
      ? { to: value() }
      : { from: Math.min(start, value()), to: Math.max(start, value()) };
  };
  return (
    <div tabindex={-1} {...root} {...control.rootHandlers}>
      <SliderTrack
        slider={props}
        inverted={props.inverted}
        control={control}
        filled={filled()}
        part={part}
      >
        <SliderThumb
          slider={props}
          control={control}
          field={field}
          value={value()}
          id={field.id()}
          name={props.thumbLabel}
          given={props.thumbProps}
          part={part}
          onElement={(element) => {
            elements.thumb = element;
          }}
        >
          {props.thumbChildren}
        </SliderThumb>
      </SliderTrack>
      <input
        type="hidden"
        name={props.name}
        value={props.scale?.(value()) ?? value()}
        {...props.hiddenInputProps}
      />
    </div>
  );
}

Slider.classes = {
  root: stableClass("Slider", "root"),
  trackContainer: stableClass("Slider", "trackContainer"),
  track: stableClass("Slider", "track"),
  bar: stableClass("Slider", "bar"),
  thumb: stableClass("Slider", "thumb"),
  label: stableClass("Slider", "label"),
  markWrapper: stableClass("Slider", "markWrapper"),
  mark: stableClass("Slider", "mark"),
  markLabel: stableClass("Slider", "markLabel"),
};
Slider.varsResolver = varsResolverOf(sliderVariables, defaults, rootVariables);
Slider.extend = extend<SliderProps>;
Slider.withProps = withProps(Slider);
