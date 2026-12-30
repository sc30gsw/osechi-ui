import * as stylex from "@stylexjs/stylex";
import { createMove } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { For, untrack } from "solid-js";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import { callHandler } from "#/src/call-handler.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { noRing, type RingStyles } from "#/src/interaction-classes.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { afterSignal, type SliderDrag, type SliderSignal } from "#/src/slider-states.ts";
import { clampTo } from "#/src/slider-values.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import type { Variables } from "#/src/variables.ts";

const afterAnotherColorSlider = ":is([data-hue], [data-alpha]) + *";

export const colorSliderLook = stylex.create({
  root: {
    "--color-slider-cap": "calc(var(--cp-thumb-size) / 2 + 0.125rem)",
    "--color-slider-outline": { default: "none", ":focus-visible": "solid" },
    "--cp-thumb-size": {
      default: "1rem",
      '[data-size="xs"]': "0.5rem",
      '[data-size="sm"]': "0.75rem",
      '[data-size="lg"]': "1.25rem",
      '[data-size="xl"]': "1.375rem",
    },
    WebkitTapHighlightColor: "transparent",
    cursor: tokens["--osechi-cursor-type"],
    height: "calc(var(--cp-thumb-size) + 0.25rem)",
    marginBlockStart: { default: 0, [`:is(${afterAnotherColorSlider})`]: "0.375rem" },
    marginInline: "var(--color-slider-cap)",
    outlineStyle: "none",
    outlineWidth: focusRing.width,
    position: "relative",
    touchAction: "none",
    userSelect: "none",
    "::before": {
      content: '""',
      insetBlock: `min(0px, (100% - ${targetSize.minimum}) / 2)`,
      insetInline: "calc(var(--color-slider-cap) * -1)",
      position: "absolute",
    },
  },
  sliderOverlay: {
    backgroundImage: "var(--color-slider-image, none)",
    backgroundPosition: checkerboard.position,
    backgroundSize: "var(--color-slider-tile, auto)",
    borderRadius: `var(--cp-radius, var(${defaultRadius.property}, 9999px))`,
    boxShadow: "var(--color-slider-line, none)",
    forcedColorAdjust: "none",
    insetBlock: 0,
    insetInline: "calc(var(--color-slider-cap) * -1)",
    position: "absolute",
  },
  thumb: {
    "--color-slider-border": "min(0.1875rem, var(--cp-thumb-size) * 0.1875)",
    backgroundColor: "var(--color-slider-thumb, transparent)",
    borderColor: "white",
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: "var(--color-slider-border)",
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    cursor: { default: "grab", "[data-dragging]": "grabbing" },
    forcedColorAdjust: "none",
    height: "var(--cp-thumb-size)",
    left: "var(--color-slider-at)",
    position: "absolute",
    top: "50%",
    transform: "translate(-50%, -50%)",
    width: "var(--cp-thumb-size)",
    "::after": {
      borderRadius: "50%",
      content: '""',
      forcedColorAdjust: "auto",
      inset: "calc(var(--color-slider-border) * -1)",
      outlineColor: focusRing.color,
      outlineOffset: focusRing.outside,
      outlineStyle: "var(--color-slider-outline)",
      outlineWidth: focusRing.width,
      position: "absolute",
    },
  },
});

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
  /** `false` takes the slider out of the tab order. Give it only where the keyboard has another way to the same value. */
  focusable?: boolean;
};

export const colorSliderKeys = [
  "children",
  "focusable",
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

export const innerLine: JSX.CSSProperties = {
  "--color-slider-line": "inset 0 0 0 0.0625rem rgba(0, 0, 0, 0.1)",
};

export function gradientBetweenCaps(colors: readonly string[]): string {
  const cap = "var(--color-slider-cap, 0px)";
  const stops = colors.map(
    (color, at) => `${color} calc(${cap} + (100% - 2 * ${cap}) * ${at / (colors.length - 1)})`,
  );
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

type ColorSliderGiven = {
  readonly props: ColorSliderOwnProps &
    Pick<JSX.HTMLAttributes<HTMLDivElement>, "onKeyDown" | "ref"> & { value: number };
  readonly max: number;
  readonly rounded: (value: number) => number;
  readonly valueText: (value: number) => string;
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
  const state: { drag: SliderDrag } = { drag: "resting" };
  const take = (signal: SliderSignal) => {
    const { drag, change, end } = afterSignal(state.drag, signal, false);
    state.drag = drag;
    if (change !== undefined) given.props.onChange?.(change);
    if (end !== undefined) given.props.onChangeEnd?.(end);
  };
  const { ref: follow, active } = createMove<HTMLDivElement>(
    ({ x }) => take({ name: "drag", to: valueAt(x) }),
    {
      shouldStart: (event) => !("button" in event && event.button !== 0),
      onScrubStart: () => {
        take({ name: "press" });
        given.props.onScrubStart?.();
      },
      onScrubEnd: () => {
        take({ name: "release" });
        given.props.onScrubEnd?.();
      },
    },
  );
  const handleKey = (event: KeyboardEvent) => {
    const move = shareAfterKey.get(event.key);
    const isShortcut = event.altKey || event.ctrlKey || event.metaKey;
    if (move === undefined || isShortcut || event.defaultPrevented) return;
    event.preventDefault();
    take({ name: "key", to: valueAt(move(share())) });
  };
  return {
    value,
    share,
    active,
    ref: [untrack(() => given.props.ref) ?? [], follow],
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
  readonly thumbColor?: (value: number) => string;
};

export function ColorSliderTrack(given: TrackGiven): JSX.Element {
  const thumb = given.part("thumb", () => ({
    style: {
      "--color-slider-at": `${given.slider.share() * 100}%`,
      "--color-slider-thumb": given.thumbColor?.(given.slider.value()),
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
      <div {...thumb} data-dragging={given.slider.active() ? "" : undefined} />
    </>
  );
}
