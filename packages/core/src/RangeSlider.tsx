import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rangeSliderVariables } from "#/src/RangeSlider.variables.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { createSliderControl } from "#/src/slider-control.ts";
import { sliderLook } from "#/src/slider-look.ts";
import {
  endAfter,
  endNear,
  pairAfter,
  type SliderEnd,
  type SliderPair,
} from "#/src/slider-pair.ts";
import {
  sliderDefaults,
  sliderPartsOf,
  sliderRootKeys,
  type SliderSharedProps,
  sliderSharedKeys,
} from "#/src/slider-props.ts";
import { createSliderField, SliderThumb, type SliderThumbProps } from "#/src/slider-thumb.tsx";
import { SliderTrack } from "#/src/slider-track.tsx";
import { pairWithin, valueNearest } from "#/src/slider-values.ts";
import { stableClass } from "#/src/stable-class.ts";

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

export type RangeSliderProps = ElementProps<
  "div",
  typeof styles,
  SliderSharedProps & {
    /** The lower and the upper value, put in order and held within `min` to `max`. A change the app does not take is undone. */
    value?: readonly [from: number, to: number];
    /** The values at the start when no `value` is given, `min` and `max` unless given. */
    defaultValue?: readonly [from: number, to: number];
    /** Called with both values when the user moves a thumb. With `value` given, a drag or a key that comes to the values it already has calls it too. */
    onChange?: (value: [from: number, to: number]) => void;
    /** Called with both values when a drag ends, after its last `onChange`, and at each key that moves a thumb, also when the thumb is at its end already. */
    onChangeEnd?: (value: [from: number, to: number]) => void;
    /** The closest the user can bring one thumb to the other, not rounded to `precision`. `restrictToMarks` does not read it: the thumbs then only keep to different marks. */
    minRange?: number;
    /** The furthest the user can take one thumb from the other, any unless given. `restrictToMarks` does not read it. */
    maxRange?: number;
    /** Moves the other thumb along when one comes closer to it than `minRange`, or further from it than `maxRange`. With `false` the thumb stops there. */
    pushOnOverlap?: boolean;
    /** Fills the track outside the two thumbs, not between them. */
    inverted?: boolean;
    /** Shown inside each thumb. An array gives its first item to the lower thumb and its second to the upper one, and a fragment is an array: put what both show in one element. */
    thumbChildren?: JSX.Element;
    /** The props of each thumb: it gets 0 for the lower one and 1 for the upper one. An `onKeyDown` here runs before the component's own work, and `preventDefault` in it skips that work. A name, a description or a value text here counts only where no prop of the slider or `Input.Wrapper` gives one. */
    thumbProps?: (index: 0 | 1) => SliderThumbProps;
    /** The accessible name of both thumbs, over `aria-label`, `aria-labelledby` and the label of an `Input.Wrapper`. */
    thumbLabel?: string;
    /** The accessible name of the lower thumb, over `thumbLabel`. */
    thumbFromLabel?: string;
    /** The accessible name of the upper thumb, over `thumbLabel`. */
    thumbToLabel?: string;
    /** Names the two hidden inputs that carry the values in a form, before `scale`: `price` gives `price_from` and `price_to`. */
    name?: string;
  }
>;

const defaults = defaultsOf<RangeSliderProps>(rangeSliderVariables)({
  ...sliderDefaults,
  minRange: 10,
  pushOnOverlap: true,
});

export function RangeSlider(rawProps: RangeSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(rangeSliderVariables, styles, props, {
    keep: [
      ...sliderSharedKeys,
      ...sliderRootKeys,
      "defaultValue",
      "inverted",
      "maxRange",
      "minRange",
      "name",
      "onChange",
      "onChangeEnd",
      "pushOnOverlap",
      "thumbChildren",
      "thumbFromLabel",
      "thumbLabel",
      "thumbProps",
      "thumbToLabel",
      "value",
    ],
    ...sliderPartsOf(props),
  });
  const bounds = () => ({ from: props.min, to: props.max });
  const [held, setHeld] = createShownValue<SliderPair>({
    value: () => props.value,
    defaultValue: () => props.defaultValue && pairWithin(props.defaultValue, bounds()),
    finalValue: () => [props.min, props.max],
    onChange: ([from, to]) => props.onChange?.([from, to]),
  });
  const pair = createMemo(() => pairWithin(held(), bounds()));
  const limits = () => ({
    minRange: props.minRange,
    maxRange: props.maxRange ?? Infinity,
    pushOnOverlap: props.pushOnOverlap,
  });
  const thumbs: { 0?: HTMLDivElement; 1?: HTMLDivElement } = {};
  const grip: { end?: SliderEnd; origin?: number } = {};
  const endHolding = (target: EventTarget | null) =>
    ([0, 1] as const).find((end) => target instanceof Node && thumbs[end]?.contains(target));
  const control = createSliderControl<SliderPair>(props, {
    onPress: (target, pointed) => {
      const [from, to] = pair();
      const pressed = endHolding(target);
      grip.end = from === to ? undefined : pressed;
      grip.origin = pressed === undefined ? undefined : pointed;
    },
    draggedTo: (at, ruler, pointed) => {
      grip.end ??= endNear(pair(), { at, pointed, origin: grip.origin });
      return grip.end === undefined ? pair() : pairAfter(pair(), grip.end, at, ruler, limits());
    },
    movedBy: (move, ruler, event) => {
      const end = endHolding(event.target) ?? grip.end ?? 0;
      thumbs[end]?.focus();
      const at = endAfter(pair(), end, move, ruler, props.minRange);
      return at === undefined ? undefined : pairAfter(pair(), end, at, ruler, limits());
    },
    onChange: ([from, to]) => {
      const [heldFrom, heldTo] = held();
      setHeld(from === heldFrom && to === heldTo ? held() : [from, to]);
    },
    onChangeEnd: ([from, to]) => props.onChangeEnd?.([from, to]),
  });
  const pairWith = (end: SliderEnd, at: number) =>
    pairAfter(pair(), end, at, control.ruler(), limits());
  const nearestOf = (end: SliderEnd, asked: number) => {
    const at = valueNearest(asked, control.ruler());
    return at === undefined ? undefined : pairWith(end, at)[end];
  };
  const givenTo = [
    createMemo(() => props.thumbProps?.(0)),
    createMemo(() => props.thumbProps?.(1)),
  ] as const;
  const field = createSliderField(givenTo[0]);
  const firstChildren = createMemo(() => props.thumbChildren);
  const childrenOf = (end: SliderEnd) => {
    const given = firstChildren();
    if (Array.isArray(given)) return given[end];
    return end === 0 ? given : props.thumbChildren;
  };
  return (
    <div tabindex={-1} {...root} {...control.rootHandlers}>
      <SliderTrack
        slider={props}
        inverted={props.inverted}
        control={control}
        filled={{ from: pair()[0], to: pair()[1] }}
        part={part}
      >
        <SliderThumb
          slider={props}
          control={control}
          field={field}
          value={pair()[0]}
          id={field.id()}
          name={props.thumbFromLabel ?? props.thumbLabel}
          given={givenTo[0]()}
          part={part}
          nearestTo={(asked) => nearestOf(0, asked)}
          onAsked={(to) => control.moveTo(pairWith(0, to))}
          onElement={(element) => {
            thumbs[0] = element;
          }}
        >
          {childrenOf(0)}
        </SliderThumb>
        <SliderThumb
          slider={props}
          control={control}
          field={field}
          value={pair()[1]}
          id={givenTo[1]()?.id}
          name={props.thumbToLabel ?? props.thumbLabel}
          given={givenTo[1]()}
          part={part}
          nearestTo={(asked) => nearestOf(1, asked)}
          onAsked={(to) => control.moveTo(pairWith(1, to))}
          onElement={(element) => {
            thumbs[1] = element;
          }}
        >
          {childrenOf(1)}
        </SliderThumb>
      </SliderTrack>
      <input
        type="hidden"
        name={props.name && `${props.name}_from`}
        value={pair()[0]}
        {...props.hiddenInputProps}
      />
      <input
        type="hidden"
        name={props.name && `${props.name}_to`}
        value={pair()[1]}
        {...props.hiddenInputProps}
      />
    </div>
  );
}

RangeSlider.classes = {
  root: stableClass("RangeSlider", "root"),
  trackContainer: stableClass("RangeSlider", "trackContainer"),
  track: stableClass("RangeSlider", "track"),
  bar: stableClass("RangeSlider", "bar"),
  thumb: stableClass("RangeSlider", "thumb"),
  label: stableClass("RangeSlider", "label"),
  markWrapper: stableClass("RangeSlider", "markWrapper"),
  mark: stableClass("RangeSlider", "mark"),
  markLabel: stableClass("RangeSlider", "markLabel"),
};
RangeSlider.extend = extend<RangeSliderProps>;
RangeSlider.withProps = withProps(RangeSlider);
