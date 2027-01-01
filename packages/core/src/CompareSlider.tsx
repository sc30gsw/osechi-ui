import { createMove } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { booleanAttribute } from "#/src/css-syntax.ts";
import {
  type CompareOrientation,
  positionAfter,
  spokenPosition,
  withinWhole,
} from "#/src/compare-slider-values.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const vertical = '[data-orientation="vertical"]';
const off = "[data-disabled]";
const hiddenHandle = "[data-hidden]";
const customHandle = "[data-custom]";
const roundHandle = `:not(${customHandle}, ${hiddenHandle})`;
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const duration = {
  default: "var(--compare-transition-duration)",
  [reducedMotion]: "0ms",
} as const;

const styles = stylex.create({
  root: {
    "--compare-divider-color": "var(--osechi-color-white, #fff)",
    "--compare-divider-width": "0.125rem",
    "--compare-handle-size": "2.25rem",
    WebkitTapHighlightColor: "transparent",
    boxSizing: "border-box",
    cursor: { default: "ew-resize", [vertical]: "ns-resize" },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ':has([role="slider"][data-hidden]:focus-visible)': "solid",
    },
    outlineWidth: focusRing.width,
    overflow: "hidden",
    pointerEvents: { default: null, [off]: "none" },
    position: "relative",
    touchAction: "none",
    userSelect: "none",
    width: "100%",
  },
  after: {
    clipPath: {
      default: "inset(0 0 0 var(--compare-position))",
      [vertical]: "inset(var(--compare-position) 0 0 0)",
    },
    inset: 0,
    overflow: "hidden",
    position: "absolute",
    transitionDuration: duration,
    transitionProperty: "clip-path",
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    zIndex: 0,
  },
  before: {
    clipPath: {
      default: "inset(0 calc(100% - var(--compare-position)) 0 0)",
      [vertical]: "inset(0 0 calc(100% - var(--compare-position)) 0)",
    },
    inset: 0,
    overflow: "hidden",
    position: "absolute",
    transitionDuration: duration,
    transitionProperty: "clip-path",
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    zIndex: 1,
  },
  divider: {
    alignItems: "center",
    backgroundColor: { default: "var(--compare-divider-color)", [forcedColors]: "CanvasText" },
    bottom: { default: 0, [vertical]: "auto" },
    boxShadow: "0 0 0.125rem rgb(0 0 0 / 0.35)",
    display: "flex",
    height: { default: "auto", [vertical]: "var(--compare-divider-width)" },
    justifyContent: "center",
    left: { default: "var(--compare-position)", [vertical]: 0 },
    pointerEvents: "none",
    position: "absolute",
    right: { default: "auto", [vertical]: 0 },
    top: { default: 0, [vertical]: "var(--compare-position)" },
    transform: { default: "translateX(-50%)", [vertical]: "translateY(-50%)" },
    transitionDuration: duration,
    transitionProperty: { default: "left", [vertical]: "top" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    width: { default: "var(--compare-divider-width)", [vertical]: "auto" },
    zIndex: 2,
  },
  handle: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [roundHandle]: { default: "var(--compare-divider-color)", [forcedColors]: "Canvas" },
    },
    borderColor: "CanvasText",
    borderRadius: "9999px",
    borderStyle: "solid",
    borderWidth: {
      default: 0,
      [roundHandle]: { default: 0, [forcedColors]: "0.0625rem" },
    },
    boxShadow: {
      default: "none",
      [roundHandle]: "0 0.0625rem 0.1875rem rgb(0 0 0 / 0.4)",
    },
    boxSizing: "border-box",
    color: {
      default: "inherit",
      [roundHandle]: { default: "var(--osechi-color-black, #000)", [forcedColors]: "CanvasText" },
    },
    cursor: { default: "grab", "[data-dragging]": "grabbing" },
    display: "flex",
    flexShrink: 0,
    height: { default: "var(--compare-handle-size)", [customHandle]: "auto" },
    justifyContent: "center",
    opacity: {
      default: 1,
      [`${off}:not(${hiddenHandle})`]: statuses.disabledOpacity,
      [hiddenHandle]: 0,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    pointerEvents: { default: "auto", [off]: "none", [hiddenHandle]: "none" },
    transform: {
      default: "none",
      "[data-dragging]": { default: "scale(0.9)", [reducedMotion]: "none" },
    },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: { default: "transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: { default: "var(--compare-handle-size)", [customHandle]: "auto" },
  },
});

const withinTheHandle = stylex.create({ box: { display: "contents" } });

export type CompareSliderProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The layer on the left of the divider, or above it when vertical. Both layers fill the slider, so give it a height, and make the content of both the same size. */
    before?: JSX.Element;
    /** The layer on the right of the divider, or under it when vertical. */
    after?: JSX.Element;
    /** The way the divider moves, `horizontal` unless given. */
    orientation?: CompareOrientation;
    /** Where the divider stands, from 0 to 100, held by the app. A value outside that range is held at its nearest end. */
    position?: number;
    /** Where the divider starts, 50 unless given. */
    defaultPosition?: number;
    /** Called with where the divider goes, from 0 to 100, at a press and at each move of a drag, a hover or a key. */
    onPositionChange?: (position: number) => void;
    /** Takes the place of the round handle. */
    handle?: JSX.Element;
    /** Draws the handle. `true` unless given. Without it a press on the slider and the keys still move the divider, and the slider shows the focus. */
    withHandle?: boolean;
    /** The divider follows the mouse without a press, except over a control in a layer. */
    changePositionOnHover?: boolean;
    /** How far an arrow key moves the divider, in percent of the slider, 5 unless given. */
    keyboardStep?: number;
    /** Slides the divider to where a key or the app puts it, for 150 milliseconds or the number given. It moves at once in a drag, with `changePositionOnHover`, and for a user who asks for reduced motion. */
    transition?: boolean | number;
    /** Keeps the user from moving the divider, takes it out of the tab order and puts the layers out of reach. */
    disabled?: boolean;
    children?: never;
  }
>;

const defaults = defaultsOf<CompareSliderProps>("CompareSlider")({
  defaultPosition: 50,
  keyboardStep: 5,
  orientation: "horizontal",
  withHandle: true,
});

const defaultTransition = 150;

const controlInALayer =
  'a[href], button, input, select, textarea, label, summary, audio[controls], video[controls], [tabindex], [role="button"], [role="link"], [contenteditable]:not([contenteditable="false"])';

const isInert = (layer: unknown) =>
  booleanAttribute(givenUnder(layer, "inert") as boolean | "" | undefined);

const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function CompareSlider(rawProps: CompareSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const [held, setHeld] = createShownValue<number>({
    value: () => props.position,
    defaultValue: () => props.defaultPosition,
    finalValue: 50,
    onChange: (position) => props.onPositionChange?.(position),
  });
  const position = () => withinWhole(held());
  const isVertical = () => props.orientation === "vertical";
  const elements: { root?: HTMLDivElement; handle?: HTMLDivElement } = {};
  const answers = ({ defaultPrevented, target }: Event) => {
    if (props.disabled || defaultPrevented) return false;
    const control = target instanceof Element ? target.closest(controlInALayer) : null;
    return (
      control === null ||
      control === elements.root ||
      elements.handle?.contains(control) === true ||
      elements.root?.contains(control) !== true
    );
  };
  const { ref: follow, active } = createMove<HTMLDivElement>(
    ({ x, y }) => {
      if (!props.disabled) setHeld((isVertical() ? y : x) * 100);
    },
    {
      shouldStart: (event) => answers(event) && !("button" in event && event.button !== 0),
      onScrubStart: () => elements.handle?.focus({ preventScroll: true, focusVisible: false }),
    },
  );
  const followHover = (event: MouseEvent & { currentTarget: HTMLDivElement }) => {
    if (!props.changePositionOnHover || active() || !answers(event)) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const share = isVertical() ? (event.clientY - top) / height : (event.clientX - left) / width;
    setHeld(withinWhole(share * 100));
  };
  const followKey = (event: KeyboardEvent) => {
    if (props.disabled || event.defaultPrevented) return;
    const to = positionAfter(position(), event, props.orientation, props.keyboardStep);
    if (to === undefined) return;
    event.preventDefault();
    setHeld(to);
  };
  const slidesFor = () => {
    if (active() || props.changePositionOnHover) return 0;
    if (typeof props.transition === "number") return props.transition;
    return props.transition ? defaultTransition : 0;
  };
  const { root, part } = createParts("CompareSlider", styles, props, {
    keep: [
      "after",
      "aria-describedby",
      "aria-label",
      "aria-labelledby",
      "aria-valuetext",
      "before",
      "changePositionOnHover",
      "defaultPosition",
      "disabled",
      "handle",
      "keyboardStep",
      "onKeyDown",
      "onMouseMove",
      "onPositionChange",
      "orientation",
      "position",
      "tabindex",
      "transition",
      "withHandle",
    ],
    mod: () => ({ orientation: props.orientation, disabled: props.disabled }),
    keptStyle: () => ({
      "--compare-position": `${position()}%`,
      "--compare-transition-duration": `${slidesFor()}ms`,
    }),
  });
  const flags = {
    get "data-disabled"() {
      return flag(props.disabled);
    },
    get "data-orientation"() {
      return props.orientation;
    },
  };
  const before = part("before");
  const after = part("after");
  const grip = part("handle");
  const custom = children(() => props.handle);
  const isCustom = () => rendersSomething(custom());
  const named = (key: "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-valuetext") =>
    props[key] ?? (givenUnder(grip, key) as string | undefined);
  return (
    <div
      {...root}
      ref={[
        untrack(() => root.ref) ?? [],
        follow,
        (element: HTMLDivElement) => {
          elements.root = element;
        },
      ]}
      onMouseMove={(event) => {
        callHandler(props.onMouseMove, event);
        followHover(event);
      }}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        if (event.target instanceof Node && elements.handle?.contains(event.target)) {
          followKey(event);
        }
      }}
    >
      <div {...after} {...flags} inert={props.disabled || position() >= 100 || isInert(after)}>
        {props.after}
      </div>
      <div {...before} {...flags} inert={props.disabled || position() <= 0 || isInert(before)}>
        {props.before}
      </div>
      <div {...part("divider")} {...flags}>
        <div
          {...grip}
          {...flags}
          role="slider"
          ref={(element: HTMLDivElement) => {
            elements.handle = element;
          }}
          tabindex={
            props.disabled
              ? -1
              : (props.tabindex ?? (givenUnder(grip, "tabindex") as number | undefined) ?? 0)
          }
          aria-label={named("aria-label")}
          aria-labelledby={named("aria-labelledby")}
          aria-describedby={named("aria-describedby")}
          aria-valuetext={named("aria-valuetext") ?? spokenPosition(position(), props.keyboardStep)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={position()}
          aria-orientation={props.orientation}
          aria-disabled={
            props.disabled
              ? "true"
              : (givenUnder(grip, "aria-disabled") as "true" | "false" | undefined)
          }
          data-custom={flag(isCustom())}
          data-dragging={flag(active())}
          data-hidden={flag(!props.withHandle)}
        >
          <Show when={isCustom()} fallback={<Grip isVertical={isVertical()} />}>
            <div
              class={props.unstyled ? undefined : compiledClass(withinTheHandle.box)}
              inert={props.disabled === true || !props.withHandle}
            >
              {custom()}
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}

function Grip(props: { readonly isVertical: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="50%"
      height="50%"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        d={
          props.isVertical
            ? "M4.5 6 8 2.5 11.5 6M4.5 10 8 13.5 11.5 10"
            : "M6 4.5 2.5 8 6 11.5M10 4.5 13.5 8 10 11.5"
        }
      />
    </svg>
  );
}

CompareSlider.classes = {
  root: stableClass("CompareSlider", "root"),
  before: stableClass("CompareSlider", "before"),
  after: stableClass("CompareSlider", "after"),
  divider: stableClass("CompareSlider", "divider"),
  handle: stableClass("CompareSlider", "handle"),
};
CompareSlider.extend = extend<CompareSliderProps>;
CompareSlider.withProps = withProps(CompareSlider);
