import { AccordionChevron, VisuallyHidden } from "@osechi/core";
import {
  carousel,
  carrierOf,
  containerKeysOf,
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
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { LibraryStyle } from "@osechi/core/authoring/library-style";
import { targetSize } from "@osechi/core/authoring/target-size.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { children, createSignal, createUniqueId, onSettled, Repeat, Show, untrack } from "solid-js";
import { carouselApiOf } from "#/src/internal-carousel-api.ts";
import { CarouselContext } from "#/src/internal-carousel-context.ts";
import type { CarouselApi, CarouselOptions } from "#/src/types.ts";
import {
  answerToKey,
  type CarouselMove,
  type CarouselOrientation,
  type CarouselStep,
  landingOf,
} from "#/src/internal-carousel-states.ts";
import { carouselVariables } from "#/src/Carousel.variables.ts";
import { CarouselSlide } from "#/src/CarouselSlide.tsx";
import { slideSizeOf } from "#/src/internal-slide-size.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Carousel: CarouselProps;
  }
}

const vertical = '[data-orientation="vertical"]';
const next = '[data-type="next"]';
const slideGap = "var(--carousel-slide-gap, 0rem)";
const sizeStep = "var(--carousel-size-step, 0.01px)";
const controlSize = "var(--carousel-control-size)";

const styles = stylex.create({
  root: {
    "--carousel-control-size": "1.625rem",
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
    "--carousel-size-step": { default: "0.01px", ":dir(rtl)": "1px" },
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
      ":dir(rtl)": "-90deg",
      [next]: "-90deg",
      [`${next}:dir(rtl)`]: "90deg",
      [vertical]: "180deg",
      [`${vertical}:dir(rtl)`]: "180deg",
      [`${vertical}${next}`]: "0deg",
      [`${vertical}${next}:dir(rtl)`]: "0deg",
    },
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: tokens["--osechi-color-surface"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: controlSize,
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: "pointer",
    display: "flex",
    justifyContent: "center",
    minHeight: controlSize,
    minWidth: controlSize,
    opacity: { default: 0.85, ":hover": 1, ":focus-visible": 1, ":active": 1 },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    pointerEvents: "auto",
    touchAction: "manipulation",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "opacity",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  indicators: {
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    gap: "0.5rem",
    insetBlockEnd: { default: tokens["--osechi-spacing-md"], [vertical]: 0 },
    insetBlockStart: { default: null, [vertical]: 0 },
    insetInlineEnd: { default: 0, [vertical]: tokens["--osechi-spacing-md"] },
    insetInlineStart: { default: 0, [vertical]: "auto" },
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
  },
  indicator: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: tokens["--osechi-color-surface"],
    borderRadius: "9999px",
    borderStyle: "none",
    borderWidth: 0,
    boxShadow: tokens["--osechi-shadow-sm"],
    boxSizing: "border-box",
    cursor: "pointer",
    height: { default: "0.3125rem", [vertical]: "1.5625rem" },
    opacity: { default: 0.6, ":hover": 1, ":focus-visible": 1, "[data-active]": 1 },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    pointerEvents: "auto",
    position: "relative",
    touchAction: "manipulation",
    width: { default: "1.5625rem", [vertical]: "0.3125rem" },
    "::after": {
      content: '""',
      insetBlock: { default: `calc((${targetSize.minimum} - 0.3125rem) / -2)`, [vertical]: 0 },
      insetInline: { default: 0, [vertical]: `calc((${targetSize.minimum} - 0.3125rem) / -2)` },
      position: "absolute",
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
    /** Width and height of the two controls. */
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
    withControls?: boolean;
    withIndicators?: boolean;
    nextControlIcon?: JSX.Element;
    previousControlIcon?: JSX.Element;
    /** While focus is in the carousel, the right arrow shows the next slide, the left arrow the previous one, in either text direction, and Home and End the first and the last. */
    withKeyboardEvents?: boolean;
    /** Gives props to the indicator of each index. */
    getIndicatorProps?: (index: number) => ControlProps;
  },
  "slide"
>;

const defaultTrack = { slideSize: "100%", slideGap: 0 } as const;

const defaults = defaultsOf<CarouselProps>(carouselVariables)({
  ...defaultTrack,
  orientation: "horizontal",
  type: "media",
  includeGapInSize: true,
  initialSlide: 0,
  withControls: true,
  withIndicators: false,
  withKeyboardEvents: true,
});

const rolesWithArrowKeys = [
  "grid",
  "listbox",
  "menu",
  "menubar",
  "radiogroup",
  "slider",
  "spinbutton",
  "tablist",
  "toolbar",
  "tree",
];

const keepsItsKeys = [
  'input, textarea, select, audio, video, [contenteditable]:not([contenteditable="false"])',
  ...rolesWithArrowKeys.map((role) => `[role="${role}"]`),
].join();

const chevronStyles = { root: { transform: "rotate(var(--carousel-chevron-turn))" } } as const;

const scrollKeys: Record<CarouselOrientation, ReadonlySet<string>> = {
  horizontal: new Set(["ArrowRight", "ArrowLeft"]),
  vertical: new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"]),
};

type CarouselReason = "next-press" | "previous-press" | "item-press" | "list-navigation";

const hasModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

const onTheContainer = () => undefined;

export function Carousel(rawProps: CarouselProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  let rootElement: HTMLElement | undefined;
  let viewportElement: HTMLElement | undefined;
  let containerElement: HTMLElement | undefined;
  let indicatorsElement: HTMLElement | undefined;

  const behaviour = createBehaviour(carousel, () => ({
    defaultPage: untrack(() => props.initialSlide) + 1,
    orientation: props.orientation,
    align: props.options?.align ?? "center",
    loop: props.options?.loop,
    slidesPerPage: props.options?.slidesToScroll,
    dragFree: props.options?.dragFree,
    skipSnaps: props.options?.skipSnaps,
    drag: props.options?.watchDrag,
    onPageChange: (page: number) => props.onSlideChange?.(page - 1),
  }));
  const { api } = behaviour;
  const read = () => {
    const place = {
      index: api.getPage() - 1,
      count: api.getPageCount() ?? 0,
      loop: props.options?.loop ?? false,
    };
    return {
      index: place.index,
      count: place.count,
      previous: landingOf("previous", place) !== place.index,
      next: landingOf("next", place) !== place.index,
    };
  };
  const [position, setPosition] = createSignal(untrack(read), {
    equals: (before, after) =>
      before.index === after.index &&
      before.count === after.count &&
      before.previous === after.previous &&
      before.next === after.next,
  });
  onSettled(() => {
    const follow = () => {
      setPosition(read());
    };
    follow();
    queueMicrotask(() => props.getApi?.(carouselApiOf(behaviour, () => viewportElement)));
    return behaviour.subscribe(() => queueMicrotask(follow));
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
    if (event.defaultPrevented || !(event.target instanceof Element) || hasModifier(event)) return;
    if (!rootElement?.contains(event.target)) return;
    const keeper = event.target.closest(keepsItsKeys);
    if (keeper !== null && keeper !== indicatorsElement) return;
    const answer = answerToKey(event.key, {
      orientation: props.orientation,
      count: position().count,
      indicator: indicatorOf(event.target),
      withKeyboardEvents: props.withKeyboardEvents,
    });
    if (answer === undefined) {
      const scrolls = scrollKeys[props.orientation].has(event.key);
      if (scrolls && viewportElement?.contains(event.target)) event.preventDefault();
      return;
    }
    event.preventDefault();
    const moved = go(answer.move, { reason: "list-navigation", event });
    if (answer.focusesIndicator) focusIndicator(api.getPage() - 1);
    else if (moved) focusShownSlide(event.target);
    announce(answer.announces);
  };

  const queryContainer = createQueryContainer(createUniqueId(), () => {
    if (props.type !== "container") return undefined;
    return [...new Map([...containerKeysOf(props.slideGap), ...containerKeysOf(props.slideSize)])];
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
    queryContainer.queries,
    queryContainer.report,
  );

  const previousIcon = children(() => props.previousControlIcon);
  const nextIcon = children(() => props.nextControlIcon);

  const { root, part } = behaviour.bind(
    createParts(carouselVariables, styles, props, {
      variables: {
        "carousel-control-size": "controlSize",
        "carousel-controls-offset": "controlsOffset",
        "carousel-height": "height",
        "carousel-slide-gap": onTheContainer,
        "carousel-slide-size": onTheContainer,
      },
      keep: [
        "children",
        "getApi",
        "getIndicatorProps",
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
        },
      },
      container: () => ({
        slot: "content",
        ours: ["aria-live"],
        own: {
          "aria-live": "off",
          ref: (element: HTMLElement) => {
            containerElement = element;
          },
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
      indicators: {
        slot: "indicator-group",
        unheard: ["onKeyDown"],
        own: {
          "aria-label": "Slides",
          ref: (element: HTMLElement) => {
            indicatorsElement = element;
          },
          get "data-orientation"() {
            return props.orientation;
          },
        },
      },
      indicator: (index: number) => ({
        slot: "indicator",
        props: () => ({ page: index + 1, id: String(index) }),
        ours: ["tabindex"],
        own: {
          "aria-label": `Go to slide ${index + 1}`,
          get "data-active"() {
            return position().index === index ? "" : undefined;
          },
          get "data-orientation"() {
            return props.orientation;
          },
          get tabindex() {
            return position().index === index ? 0 : -1;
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
      <VisuallyHidden role="status" aria-live="polite" aria-atomic="true">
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
        <div {...part("indicators")}>
          <Repeat count={position().count}>
            {(index) => (
              <button {...part("indicator", () => props.getIndicatorProps?.(index), index)} />
            )}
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
  indicators: stableClass("Carousel", "indicators"),
  indicator: stableClass("Carousel", "indicator"),
};
Carousel.extend = extend<CarouselProps>;
Carousel.withProps = withProps(Carousel);
