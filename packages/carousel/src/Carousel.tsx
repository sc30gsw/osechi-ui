import { AccordionChevron, VisuallyHidden } from "@osechi/core";
import {
  carousel,
  carrierOf,
  containerKeysOf,
  themeWidthsOf,
  type ContainerProp,
  createBehaviour,
  createParts,
  createQueryContainer,
  defaultsOf,
  eachValue,
  type ElementProps,
  extend,
  rendersSomething,
  type ScaleValue,
  stableClass,
  useTheme,
  type VariableProp,
  variablesResolver,
  withBase,
  withDefaults,
  withProps,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { LibraryStyle } from "@osechi/core/authoring/library-style";
import { shrinks, statuses } from "@osechi/core/authoring/statuses.stylex";
import { targetSize } from "@osechi/core/authoring/target-size.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import {
  children,
  createMemo,
  createSignal,
  createUniqueId,
  onSettled,
  Repeat,
  Show,
  untrack,
} from "solid-js";
import { carouselApiOf } from "#/src/internal-carousel-api.ts";
import { autoplaySettings, createCarouselAutoplay } from "#/src/internal-carousel-autoplay.ts";
import { CarouselContext } from "#/src/internal-carousel-context.ts";
import type { CarouselApi, CarouselAutoplay, CarouselOptions } from "#/src/types.ts";
import {
  answerToKey,
  type CarouselMove,
  type CarouselOrientation,
  type CarouselStep,
  landingOf,
} from "#/src/internal-carousel-states.ts";
import { carouselVariables } from "#/src/Carousel.variables.ts";
import { CarouselSlide } from "#/src/CarouselSlide.tsx";
import { scrollsTheSlides, widgetWithArrowKeys } from "#/src/internal-carousel-keys.ts";
import { createCarouselJump } from "#/src/internal-carousel-jump.ts";
import { isElement } from "#/src/internal-element.ts";
import { slideSizeOf } from "#/src/internal-slide-size.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Carousel: CarouselProps;
  }
}

const vertical = '[data-orientation="vertical"]';
const next = '[data-type="next"]';
const rightToLeft = `:where(${writingDirection.rightToLeft})`;
const slideGap = "var(--carousel-slide-gap, 0rem)";
const sizeStep = "var(--carousel-size-step, 0.01px)";
const controlSize = "var(--carousel-control-size)";
const inactive = "[data-inactive]";
const mouse = "@media (hover: hover)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const fluidEase = "cubic-bezier(0.32, 0.72, 0, 1)";
const dotSize = "0.5rem";
const restingDot = "rgb(255 255 255 / 0.6)";
const shownDot = "#fff";
const shownDotSize = "1.375rem";
const shownDotGrowth = `calc(${shownDotSize} - ${dotSize})`;
const indicatorCount = "var(--carousel-indicator-count)";
const dotGap = `calc(${targetSize.minimum} - ${dotSize})`;
const reachPastDot = `calc(${dotGap} / 2)`;
const gapThatFits = `calc((100% - ${shownDotGrowth}) / ${indicatorCount} - ${dotSize})`;
const leastGap = `calc(40% / ${indicatorCount})`;

const controlLook = {
  WebkitTapHighlightColor: "transparent",
  WebkitUserSelect: "none",
  alignItems: "center",
  appearance: "none",
  backgroundColor: {
    default: tokens["--osechi-color-surface"],
    [`:hover:not(${inactive})`]: {
      default: null,
      [mouse]: tokens["--osechi-color-surface-tertiary"],
    },
    [`:active:not(${inactive})`]: tokens["--osechi-color-surface-tertiary"],
  },
  borderColor: "transparent",
  borderRadius: controlSize,
  borderStyle: "solid",
  borderWidth: "0.0625rem",
  boxShadow: tokens["--osechi-shadow-sm"],
  boxSizing: "border-box",
  color: tokens["--osechi-color-text"],
  cursor: { default: tokens["--osechi-cursor-type"], [inactive]: "not-allowed" },
  display: "flex",
  justifyContent: "center",
  minHeight: controlSize,
  minWidth: controlSize,
  opacity: { default: 1, [inactive]: statuses.disabledOpacity },
  outlineColor: focusRing.color,
  outlineOffset: focusRing.outside,
  outlineStyle: { default: "none", ":focus-visible": "solid" },
  outlineWidth: focusRing.width,
  padding: 0,
  pointerEvents: "auto",
  touchAction: "manipulation",
  transform: { default: null, [`:active:not(${inactive})`]: shrinks.to97 },
  "--osechic-press-x": "50%",
  "--osechic-press-y": "50%",
  transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
  transitionProperty: { default: "transform, background-color, opacity", [reducedMotion]: "none" },
  transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-out"]}`,
  userSelect: "none",
} as const;

const styles = stylex.create({
  root: {
    "--carousel-control-size": "2.25rem",
    "--carousel-controls-offset": tokens["--osechi-spacing-sm"],
    "--carousel-height": "auto",
    boxSizing: "border-box",
    position: "relative",
  },
  viewport: {
    containerType: { default: null, '[data-type="container"]': "inline-size" },
    height: "var(--carousel-height)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    overflow: "hidden",
    scrollbarWidth: "none",
  },
  container: {
    "--carousel-size-step": { default: "0.01px", [rightToLeft]: "1px" },
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    gap: slideGap,
    height: "var(--carousel-height)",
  },
  controls: {
    alignItems: "center",
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    insetBlockEnd: { default: null, [vertical]: 0 },
    insetBlockStart: { default: `calc(50% - ${controlSize} / 2)`, [vertical]: 0 },
    insetInlineEnd: { default: 0, [vertical]: "auto" },
    insetInlineStart: { default: 0, [vertical]: `calc(50% - ${controlSize} / 2)` },
    justifyContent: "space-between",
    paddingBlock: { default: 0, [vertical]: "var(--carousel-controls-offset)" },
    paddingInline: { default: "var(--carousel-controls-offset)", [vertical]: 0 },
    pointerEvents: "none",
    position: "absolute",
    zIndex: 1,
  },
  control: {
    "--carousel-chevron-turn": {
      default: "90deg",
      [rightToLeft]: "-90deg",
      [next]: "-90deg",
      [`${next}${rightToLeft}`]: "90deg",
      [vertical]: "180deg",
      [`${vertical}${rightToLeft}`]: "180deg",
      [`${vertical}${next}`]: "0deg",
      [`${vertical}${next}${rightToLeft}`]: "0deg",
    },
    ...controlLook,
  },
  playControl: {
    ...controlLook,
    insetBlockStart: "var(--carousel-controls-offset)",
    insetInlineStart: {
      default: `calc(50% - ${controlSize} / 2)`,
      [vertical]: "var(--carousel-controls-offset)",
    },
    position: "absolute",
    zIndex: 1,
  },
  indicators: {
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    gap: `min(${dotGap}, max(${leastGap}, ${gapThatFits}))`,
    insetBlockEnd: { default: tokens["--osechi-spacing-md"], [vertical]: 0 },
    insetBlockStart: { default: null, [vertical]: 0 },
    insetInlineEnd: { default: 0, [vertical]: tokens["--osechi-spacing-md"] },
    insetInlineStart: { default: 0, [vertical]: "auto" },
    isolation: "isolate",
    justifyContent: "center",
    paddingBlock: { default: 0, [vertical]: reachPastDot },
    paddingInline: { default: reachPastDot, [vertical]: 0 },
    pointerEvents: "none",
    position: "absolute",
  },
  indicator: {
    "--carousel-dot-color": {
      default: restingDot,
      ":hover": { default: null, [mouse]: shownDot },
      ":focus-visible": shownDot,
      "[data-active]": shownDot,
    },
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: { default: "var(--carousel-dot-color)", [forcedColors]: "ButtonText" },
    borderRadius: "9999px",
    borderStyle: "none",
    borderWidth: 0,
    boxShadow: tokens["--osechi-shadow-sm"],
    boxSizing: "border-box",
    cursor: tokens["--osechi-cursor-type"],
    height: { default: dotSize, [`${vertical}[data-active]`]: shownDotSize },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    pointerEvents: "auto",
    position: "relative",
    touchAction: "manipulation",
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: { default: "width, height, background-color", [reducedMotion]: "none" },
    transitionTimingFunction: fluidEase,
    width: { default: dotSize, [`[data-active]:not(${vertical})`]: shownDotSize },
    "::after": {
      content: '""',
      inset: `calc(-1 * ${reachPastDot})`,
      position: "absolute",
      zIndex: -1,
    },
  },
});

type DataProps = { [Name in `data-${string}`]?: string | number | boolean | undefined };

type ControlProps = Omit<ComponentProps<"button">, "children"> & DataProps;

export type CarouselProps = ElementProps<
  "div",
  typeof styles,
  {
    /** `Carousel.Slide` components. */
    children?: JSX.Element;
    options?: CarouselOptions;
    /** Called on each request for the next slide, by its control or a key, also at the last slide. */
    onNextSlide?: () => void;
    /** Called on each request for the previous slide, by its control or a key, also at the first slide. */
    onPreviousSlide?: () => void;
    /** Called with the index of the new slide, from 0. */
    onSlideChange?: (index: number) => void;
    /** Receives the functions that move the carousel, once it is on the page. */
    getApi?: (api: CarouselApi) => void;
    nextControlProps?: ControlProps;
    previousControlProps?: ControlProps;
    /** Width and height of the controls. */
    controlSize?: VariableProp<typeof carouselVariables, "carousel-control-size">;
    /** The space between a control and the edge of the carousel. */
    controlsOffset?: VariableProp<typeof carouselVariables, "carousel-controls-offset">;
    /** The width of a slide, or its height when vertical. A percentage is a share of the carousel. */
    slideSize?: ContainerProp<string | number>;
    slideGap?: ContainerProp<ScaleValue<"spacing">>;
    orientation?: CarouselOrientation;
    /** `media` keys `slideSize` and `slideGap` by the width of the page, `container` by the width of the carousel. */
    type?: "media" | "container";
    /** A vertical carousel needs one. */
    height?: VariableProp<typeof carouselVariables, "carousel-height">;
    /** Takes the gap out of `slideSize`, so that two slides of `50%` fill the carousel. Otherwise the gap is added to it. */
    includeGapInSize?: boolean;
    /** The index of the slide to start with. */
    initialSlide?: number;
    /** The slides move on by themselves, from the last to the first too. A control at the top stops and starts them. A press of a slide and focus that comes to one from the keyboard stop them, unless the settings say otherwise. They wait under the mouse, on a hidden page and out of view. With reduced motion they start stopped. */
    autoplay?: CarouselAutoplay;
    withControls?: boolean;
    withIndicators?: boolean;
    nextControlIcon?: JSX.Element;
    previousControlIcon?: JSX.Element;
    /** While focus is in the carousel, the right arrow shows the next slide, the left arrow the previous one, in either text direction, and Home and End the first and the last. */
    withKeyboardEvents?: boolean;
    /** Gives props to the indicator of each index. */
    getIndicatorProps?: (index: number) => ControlProps | undefined;
    /** Gives props to the control that stops and starts `autoplay`. */
    getPlayControlProps?: (isPlaying: boolean) => ControlProps | undefined;
  },
  "slide"
>;

const defaultTrack = { slideSize: "100%", slideGap: 0 } as const;

const defaults = defaultsOf<CarouselProps>(carouselVariables)({
  ...defaultTrack,
  autoplay: false,
  orientation: "horizontal",
  type: "media",
  includeGapInSize: true,
  initialSlide: 0,
  withControls: true,
  withIndicators: false,
  withKeyboardEvents: true,
});

const chevronStyles = { root: { transform: "rotate(var(--carousel-chevron-turn))" } } as const;

type CarouselReason = "next-press" | "previous-press" | "item-press" | "list-navigation";

const hasModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

const onTheContainer = () => undefined;

const rootVariables = rootVariablesOf(carouselVariables, defaults, {
  variables: {
    "carousel-control-size": "controlSize",
    "carousel-controls-offset": "controlsOffset",
    "carousel-height": "height",
    "carousel-slide-gap": onTheContainer,
    "carousel-slide-size": onTheContainer,
  },
});

export function Carousel(rawProps: CarouselProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  let rootElement: HTMLElement | undefined;
  let viewportElement: HTMLElement | undefined;
  let containerElement: HTMLElement | undefined;
  let indicatorsElement: HTMLElement | undefined;

  const rotates = createMemo(() => props.autoplay !== false);
  const [shownIndex, setShownIndex] = createSignal(untrack(() => props.initialSlide));
  const [isQuiet, setIsQuiet] = createSignal(true);
  const settings = createMemo(() => autoplaySettings(props.autoplay, shownIndex()));
  const jump = createCarouselJump();
  const behaviour = createBehaviour(carousel, () => ({
    onPageChangeComplete: jump.stopsMoving,
    defaultPage: untrack(() => props.initialSlide) + 1,
    orientation: props.orientation,
    align: props.options?.align ?? "center",
    loop: props.options?.loop,
    slidesPerPage: props.options?.slidesToScroll,
    dragFree: props.options?.dragFree,
    skipSnaps: props.options?.skipSnaps,
    drag: props.options?.watchDrag,
    defaultPlaying: untrack(() => settings().starts),
    interval: settings().delay,
    onPlayingChange: (playing, change) => autoplay.onPlayingChange(playing, change),
    onPageChange: (page, { reason }) => {
      const isByItself = reason === "timeout";
      setIsQuiet(isByItself);
      if (isByItself) {
        autoplay.shows(page - 1);
      }
      if (isByItself && untrack(settings).jump && viewportElement) {
        jump.jumpsAheadOfTheSpring(viewportElement, props.orientation);
      } else {
        jump.startsMoving();
      }
      props.onSlideChange?.(page - 1);
    },
  }));
  const { api } = behaviour;
  const autoplay = createCarouselAutoplay({
    behaviour,
    rotates,
    settings,
    root: () => rootElement,
  });
  const read = () => {
    const place = {
      index: api.getPage() - 1,
      count: api.getPageCount() ?? 0,
      loop: props.options?.loop ?? false,
    };
    return {
      index: place.index,
      count: place.count,
      playing: api.isPlaying(),
      previous: landingOf("previous", place) !== place.index,
      next: landingOf("next", place) !== place.index,
    };
  };
  const [position, setPosition] = createSignal(untrack(read), {
    equals: (before, after) =>
      before.index === after.index &&
      before.count === after.count &&
      before.playing === after.playing &&
      before.previous === after.previous &&
      before.next === after.next,
  });
  onSettled(() => {
    let isGone = false;
    const follow = () => {
      if (isGone) return;
      setPosition(read());
      setShownIndex(api.getPage() - 1);
      autoplay.follow();
    };
    follow();
    queueMicrotask(() => {
      if (!isGone) props.getApi?.(carouselApiOf(behaviour, () => viewportElement, autoplay));
    });
    const leave = behaviour.subscribe(() => queueMicrotask(follow));
    return () => {
      isGone = true;
      leave();
    };
  });

  const announce = (step: CarouselStep | undefined) => {
    if (step === "next") props.onNextSlide?.();
    if (step === "previous") props.onPreviousSlide?.();
  };
  const go = (move: CarouselMove, by: { reason: CarouselReason; event: Event }) => {
    if (position().count === 0) return false;
    return typeof move === "object" ? api.setPage(move.to + 1, by) : api[move](by);
  };
  const press = (step: CarouselStep) => (event: Event) => {
    go(step, { reason: `${step}-press`, event });
    announce(step);
    event.preventDefault();
  };
  const focusShownSlide = (from: Element) => {
    const slides = [...(containerElement?.children ?? [])];
    const left = slides.find((slide) => slide.contains(from));
    const shown = slides.find((slide) => slide.hasAttribute("data-active"));
    if (left === undefined || left.hasAttribute("data-active")) return;
    if (!(shown instanceof HTMLElement)) return;
    if (!shown.hasAttribute("tabindex")) shown.setAttribute("tabindex", "-1");
    shown.dispatchEvent(new FocusEvent("focusin"));
    shown.focus({ preventScroll: true });
  };
  const indicatorOf = (target: Element) => {
    const index = [...(indicatorsElement?.children ?? [])].indexOf(target);
    return index === -1 ? undefined : index;
  };
  const focusIndicator = (index: number) => {
    const indicator = indicatorsElement?.children[index];
    if (indicator instanceof HTMLElement) indicator.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const { currentTarget: root, target } = event;
    if (event.defaultPrevented || hasModifier(event)) return;
    if (!isElement(root) || !isElement(target) || !root.contains(target)) {
      return;
    }
    const widget = widgetWithArrowKeys(target, root);
    const answer =
      widget === undefined || widget === indicatorsElement
        ? answerToKey(event.key, {
            orientation: props.orientation,
            count: position().count,
            indicator: indicatorOf(target),
            withKeyboardEvents: props.withKeyboardEvents,
          })
        : undefined;
    if (answer === undefined) {
      const viewport = viewportElement;
      if (viewport && scrollsTheSlides(event.key, target, viewport, props.orientation)) {
        event.preventDefault();
      }
      return;
    }
    event.preventDefault();
    const moved = go(answer.move, { reason: "list-navigation", event });
    if (answer.focusesIndicator) focusIndicator(api.getPage() - 1);
    else if (moved) focusShownSlide(target);
    announce(answer.announces);
  };

  const queryContainer = createQueryContainer(createUniqueId(), () => {
    if (props.type !== "container") return themeWidthsOf(theme());
    const keyed = new Map([
      ...containerKeysOf(props.slideGap, theme()),
      ...containerKeysOf(props.slideSize, theme()),
    ]);
    return { query: "container", widths: [...keyed] };
  });
  const track = variablesResolver(
    carouselVariables,
    {
      "carousel-slide-gap": () =>
        withBase<ScaleValue<"spacing">>(props.slideGap, defaultTrack.slideGap),
      "carousel-slide-size": () =>
        eachValue(withBase(props.slideSize, defaultTrack.slideSize), (size) =>
          slideSizeOf(size, { gap: slideGap, includesGap: props.includeGapInSize, step: sizeStep }),
        ),
    },
    props,
    theme,
    queryContainer.queries,
    queryContainer.report,
  );

  const previousIcon = children(() => props.previousControlIcon);
  const nextIcon = children(() => props.nextControlIcon);

  const { root, part } = behaviour.bind(
    createParts(carouselVariables, styles, props, {
      ...rootVariables,
      keep: [
        "autoplay",
        "children",
        "getApi",
        "getIndicatorProps",
        "getPlayControlProps",
        "includeGapInSize",
        "initialSlide",
        "nextControlIcon",
        "nextControlProps",
        "onNextSlide",
        "onPreviousSlide",
        "onSlideChange",
        "options",
        "orientation",
        "previousControlIcon",
        "previousControlProps",
        "slideGap",
        "slideSize",
        "type",
        "withControls",
        "withIndicators",
        "withKeyboardEvents",
      ],
      mod: () => ({ orientation: props.orientation, includeGapInSize: props.includeGapInSize }),
    }),
    {
      root: {
        slot: "root",
        own: {
          onKeyDown,
          ref: (element: HTMLElement) => {
            rootElement = element;
          },
        },
      },
      viewport: {
        slot: "viewport",
        unheard: ["onKeyDown"],
        own: {
          ref: (element: HTMLElement) => {
            viewportElement = element;
          },
          get "data-type"() {
            return props.type;
          },
          onPointerDown: (event: PointerEvent) => {
            if (props.options?.watchDrag !== false) autoplay.onPointerDown(event);
          },
        },
      },
      container: () => ({
        slot: "content",
        ours: ["aria-live"],
        own: {
          "aria-live": "off",
          ref: (element: HTMLElement) => {
            containerElement = element;
            autoplay.focusRef(element);
          },
          onFocusIn: autoplay.onFocusIn,
        },
      }),
      control: (step: CarouselStep) => ({
        slot: step,
        ours: ["aria-disabled"],
        own: {
          get "aria-disabled"() {
            return position()[step] ? "false" : "true";
          },
          "aria-label": step === "next" ? "Next slide" : "Previous slide",
          "data-type": step,
          get "data-inactive"() {
            return position()[step] ? undefined : "";
          },
          get "data-orientation"() {
            return props.orientation;
          },
          get tabindex() {
            return position()[step] ? 0 : -1;
          },
          onClick: press(step),
        },
      }),
      playControl: () => ({
        slot: "play-toggle",
        own: {
          get "aria-label"() {
            return position().playing ? "Stop automatic slide show" : "Start automatic slide show";
          },
          get "data-orientation"() {
            return props.orientation;
          },
        },
      }),
      indicators: () => ({
        slot: "indicator-group",
        unheard: ["onKeyDown"],
        ours: ["role"],
        own: {
          role: "group",
          "aria-label": "Slides",
          ref: (element: HTMLElement) => {
            indicatorsElement = element;
          },
          get "data-orientation"() {
            return props.orientation;
          },
        },
      }),
      indicator: (index: number) => ({
        slot: "indicator",
        props: () => ({ page: index + 1, id: String(index) }),
        ours: ["role", "aria-selected", "tabindex"],
        own: {
          "aria-label": `Go to slide ${index + 1}`,
          get "aria-current"() {
            return position().index === index ? "true" : undefined;
          },
          get "data-active"() {
            return position().index === index ? "" : undefined;
          },
          get "data-orientation"() {
            return props.orientation;
          },
          onClick: (event: Event) => {
            go({ to: index }, { reason: "item-press", event });
            event.preventDefault();
          },
          onMouseDown: (event: Event) => event.preventDefault(),
        },
      }),
    },
  );

  return (
    <div {...root}>
      <Show when={queryContainer.rules()}>
        {(rules) => <LibraryStyle of="carousel" css={rules()} />}
      </Show>
      <Show when={rotates() && position().count !== 1}>
        <button {...part("playControl", () => props.getPlayControlProps?.(position().playing))}>
          <svg width="1em" height="1em" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={position().playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M5 3l8 5-8 5z"} />
          </svg>
        </button>
      </Show>
      <VisuallyHidden
        role="status"
        aria-live={position().playing && isQuiet() ? "off" : "polite"}
        aria-atomic="true"
      >
        {position().count > 0 ? `Slide ${position().index + 1} of ${position().count}` : ""}
      </VisuallyHidden>
      <Show when={props.withControls}>
        <div {...part("controls")} data-orientation={props.orientation}>
          <button {...part("control", () => props.previousControlProps, "previous")}>
            <Show
              when={rendersSomething(previousIcon())}
              fallback={<AccordionChevron styles={chevronStyles} />}
            >
              {previousIcon()}
            </Show>
          </button>
          <button {...part("control", () => props.nextControlProps, "next")}>
            <Show
              when={rendersSomething(nextIcon())}
              fallback={<AccordionChevron styles={chevronStyles} />}
            >
              {nextIcon()}
            </Show>
          </button>
        </div>
      </Show>
      <div {...part("viewport")}>
        <CarouselContext
          value={{
            behaviour,
            orientation: () => props.orientation,
            carried: carrierOf("Carousel", props, theme, { passesUnstyled: true }),
          }}
        >
          <div
            {...part("container", () => ({
              class: [...track.resolved().classes],
              style: track.resolved().properties,
            }))}
          >
            {props.children}
          </div>
        </CarouselContext>
      </div>
      <Show when={props.withIndicators}>
        <div
          {...part("indicators", () => ({
            style: { "--carousel-indicator-count": String(position().count) },
          }))}
        >
          <Repeat count={position().count}>
            {(index) => {
              const indicator = part("indicator", () => props.getIndicatorProps?.(index), index);
              return <button {...indicator} />;
            }}
          </Repeat>
        </div>
      </Show>
    </div>
  );
}

Carousel.Slide = CarouselSlide;
Carousel.classes = {
  root: stableClass("Carousel", "root"),
  viewport: stableClass("Carousel", "viewport"),
  container: stableClass("Carousel", "container"),
  slide: stableClass("Carousel", "slide"),
  controls: stableClass("Carousel", "controls"),
  control: stableClass("Carousel", "control"),
  playControl: stableClass("Carousel", "playControl"),
  indicators: stableClass("Carousel", "indicators"),
  indicator: stableClass("Carousel", "indicator"),
};
Carousel.varsResolver = varsResolverOf(carouselVariables, defaults, rootVariables);
Carousel.extend = extend<CarouselProps>;
Carousel.withProps = withProps(Carousel);
