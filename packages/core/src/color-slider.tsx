import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { For, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { createColorDrag, isShortcut } from "#/src/color-drag.ts";
import { noRing, type RingStyles } from "#/src/interaction-classes.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { sliderForAgent } from "#/src/slider-for-agent.ts";
import { clampTo } from "#/src/slider-values.ts";
import type { VariableProp } from "#/src/style-props.ts";
import type { TrackLook } from "#/src/track-look.ts";
import type { Variables } from "#/src/variables.ts";

const rings = stylex.create({
  always: { "--color-slider-outline": { default: "none", ":focus": "solid" } },
  never: { "--color-slider-outline": "none" },
});

export const colorSliderRings: RingStyles = {
  always: rings.always,
  never: rings.never,
  ownClass: { ...noRing, ...rings.never },
};

type ThumbSizeVariable = Variables<{
  readonly "cp-thumb-size": { readonly kind: "length"; readonly responsive: false };
}>;

export type ColorSliderSize = VariableProp<
  ThumbSizeVariable,
  "cp-thumb-size",
  "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {})
>;

export type ColorSliderOwnProps = {
  children?: never;
  /** Called with the value the user moves to, at most once a frame in a drag. The thumb stays where `value` says until the app takes it. */
  onChange?: (value: number) => void;
  /** Called with the value when a drag ends, after its last `onChange`, and at each key that moves the thumb, also when it is at the end already. */
  onChangeEnd?: (value: number) => void;
  /** Called when the user presses the slider. */
  onScrubStart?: () => void;
  /** Called when a drag is over, after `onChangeEnd`. */
  onScrubEnd?: () => void;
  /** The diameter of the thumb, which the height of the track follows: a step, a number of pixels or any CSS length. */
  size?: ColorSliderSize;
  /** `thick`, unless given, keeps the thumb inside the track. `thin` is a thin track that the thumb stands out of, over and under it, and on a touch screen the area that takes a press is at least `2.75rem` high. */
  look?: TrackLook;
  /** `false` takes the slider out of the tab order. Give it only where the keyboard has another way to the same value. With either value, a press that starts a drag gives the slider no focus. */
  focusable?: boolean;
};

export const colorSliderKeys = [
  "children",
  "focusable",
  "look",
  "onChange",
  "onChangeEnd",
  "onKeyDown",
  "onScrubEnd",
  "onScrubStart",
  "ref",
  "size",
  "value",
] as const;

const keyShare = 0.05;

const shareAfterKey = new Map<string, (share: number) => number>([
  ["ArrowRight", (share) => share + keyShare],
  ["ArrowUp", (share) => share + keyShare],
  ["ArrowLeft", (share) => share - keyShare],
  ["ArrowDown", (share) => share - keyShare],
  ["Home", () => 0],
  ["End", () => 1],
]);

export type ColorSliderChannel = {
  readonly max: number;
  readonly rounded: (value: number) => number;
  readonly valueText: (value: number) => string;
};

type ColorSliderGiven = ColorSliderChannel & {
  readonly props: ColorSliderOwnProps &
    Pick<JSX.HTMLAttributes<HTMLDivElement>, "onKeyDown" | "ref"> & { value: number };
};

type Attributes = Pick<
  JSX.HTMLAttributes<HTMLDivElement>,
  "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "aria-valuetext" | "role" | "tabindex"
>;

type ColorSlider = {
  readonly value: () => number;
  readonly share: () => number;
  readonly active: () => boolean;
  readonly ref: JSX.HTMLAttributes<HTMLDivElement>["ref"];
  readonly onKeyDown: (
    event: KeyboardEvent & { currentTarget: HTMLDivElement; target: Element },
  ) => void;
  readonly attributes: Attributes;
};

export function createColorSlider(given: ColorSliderGiven): ColorSlider {
  const value = () => clampTo(given.props.value, { from: 0, to: given.max });
  const share = () => value() / given.max;
  const valueAt = (to: number) => given.rounded(clampTo(to, { from: 0, to: 1 }) * given.max);
  const {
    ref: follow,
    active,
    moveByKey,
    moveTo,
  } = createColorDrag<number>({
    valueAt: ({ x }) => valueAt(x),
    onChange: (to) => given.props.onChange?.(to),
    onChangeEnd: (to) => given.props.onChangeEnd?.(to),
    onScrubStart: () => given.props.onScrubStart?.(),
    onScrubEnd: () => given.props.onScrubEnd?.(),
  });
  const tellAgent = sliderForAgent({
    value,
    reached: () => ({ from: 0, to: given.max }),
    isOff: () => false,
    nearestTo: (asked) => valueAt(asked / given.max),
    move: moveTo,
  });
  const handleKey = (event: KeyboardEvent) => {
    const move = shareAfterKey.get(event.key);
    if (move === undefined || isShortcut(event) || event.defaultPrevented) return;
    moveByKey(event, valueAt(move(share())));
  };
  return {
    value,
    share,
    active,
    ref: [untrack(() => given.props.ref) ?? [], follow, tellAgent ?? []],
    onKeyDown: (event) => {
      callHandler(given.props.onKeyDown, event);
      handleKey(event);
    },
    get attributes() {
      return {
        role: "slider",
        tabindex: given.props.focusable ? 0 : -1,
        "aria-valuemin": 0,
        "aria-valuemax": given.max,
        "aria-valuenow": value(),
        "aria-valuetext": given.valueText(value()),
      } as const;
    },
  };
}

type TrackGiven = {
  readonly slider: ColorSlider;
  readonly part: (name: "sliderOverlay" | "thumb", given: GivenToPart) => object;
  readonly overlays: readonly JSX.CSSProperties[];
  readonly look?: TrackLook;
  readonly thumbStyle?: (value: number) => JSX.CSSProperties;
};

export function ColorSliderTrack(given: TrackGiven): JSX.Element {
  const thumb = given.part("thumb", () => ({
    style: {
      "--color-slider-at": `${given.slider.share() * 100}%`,
      ...given.thumbStyle?.(given.slider.value()),
    },
  }));
  return (
    <>
      <For each={given.overlays} keyed={false}>
        {(overlay) => {
          const drawn = given.part("sliderOverlay", () => ({ style: overlay() }));
          return <div {...drawn} />;
        }}
      </For>
      <div
        {...thumb}
        data-look={given.look}
        data-dragging={given.slider.active() ? "" : undefined}
      />
    </>
  );
}
