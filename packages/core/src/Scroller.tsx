import { createScroller } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { createDirection } from "#/src/direction.tsx";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stepIntoTheClear } from "#/src/scroller-clear-area.ts";
import { ScrollerControl, type ScrollerControlProps } from "#/src/scroller-control.tsx";
import { scrollerVariables } from "#/src/Scroller.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const end = '[data-position="end"]';
const rightToLeft = `:where(${writingDirection.rightToLeft})`;
const forcedColors = "@media (forced-colors: active)";
const roomForARing = "0.25rem";
const mouse = "@media (hover: hover)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    "--scroller-background-color": tokens["--osechi-color-body"],
    "--scroller-control-size": {
      default: "3.125rem",
      '[data-size="xs"]': "1.875rem",
      '[data-size="sm"]': "2.5rem",
      '[data-size="lg"]': "3.75rem",
      '[data-size="xl"]': "4.375rem",
    },
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    maxWidth: "100%",
    overflowX: "clip",
    position: "relative",
  },
  container: {
    cursor: {
      default: null,
      "[data-draggable]": "grab",
      "[data-dragging]": "grabbing",
    },
    flexBasis: 0,
    flexGrow: 1,
    marginBlock: `calc(-1 * ${roomForARing})`,
    minWidth: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    overflowX: "auto",
    overflowY: "hidden",
    paddingBlock: roomForARing,
    scrollbarWidth: "none",
    WebkitUserSelect: { default: null, "[data-draggable]": "none" },
    userSelect: { default: null, "[data-draggable]": "none" },
    "::-webkit-scrollbar": { display: "none" },
  },
  content: {
    display: "inline-flex",
    whiteSpace: "nowrap",
  },
  control: {
    "--scroller-chevron-scale": { default: "1", ":active": "0.9" },
    "--scroller-chevron-turn": {
      default: "90deg",
      [rightToLeft]: "-90deg",
      [end]: "-90deg",
      [`${end}${rightToLeft}`]: "90deg",
    },
    "--scroller-fade": {
      default: "to right",
      [rightToLeft]: "to left",
      [end]: "to left",
      [`${end}${rightToLeft}`]: "to right",
    },
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: { default: "transparent", [forcedColors]: "Canvas" },
    backgroundImage:
      "linear-gradient(var(--scroller-fade), var(--scroller-background-color) 40%, transparent)",
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-muted"],
      ":hover": { default: null, [mouse]: tokens["--osechi-color-text"] },
      ":active": tokens["--osechi-color-text"],
    },
    cursor: tokens["--osechi-cursor-type"],
    display: "flex",
    font: "inherit",
    insetBlock: 0,
    insetInlineEnd: { default: null, [end]: 0 },
    insetInlineStart: { default: 0, [end]: "auto" },
    justifyContent: { default: "flex-start", [end]: "flex-end" },
    margin: 0,
    opacity: { default: 1, "[data-hidden]": 0 },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    pointerEvents: { default: "auto", "[data-hidden]": "none" },
    position: "absolute",
    touchAction: "manipulation",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: { default: "opacity, color", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--scroller-control-size)",
    zIndex: 1,
  },
  chevron: {
    flexShrink: 0,
    transform: {
      default: "rotate(var(--scroller-chevron-turn)) scale(var(--scroller-chevron-scale))",
      [reducedMotion]: "rotate(var(--scroller-chevron-turn))",
    },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
});

export type ScrollerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The content, whose text stays on one line. Give a row that wraps, such as `Group`, `wrap="nowrap"`. Where nothing in it takes focus, give `attributes={{ container: { tabindex: 0 } }}`, or not every browser scrolls it with the keyboard. */
    children?: JSX.Element;
    /** How many pixels a press of a control scrolls, 200 unless given. */
    scrollAmount?: number;
    /** The width of the controls and their fades, `md` unless given: `xs` to `xl`, a number of pixels or any CSS length. */
    controlSize?: VariableProp<
      typeof scrollerVariables,
      "scroller-control-size",
      "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {})
    >;
    /** The colour the content fades into under a control: a palette, a palette's shade or any CSS colour. Give it the colour of what the scroller stands on, the page's unless given. */
    edgeGradientColor?: VariableProp<typeof scrollerVariables, "scroller-background-color">;
    /** Gives props to the control at the start. Its `onClick` runs before the scroll, and `preventDefault` in it keeps the content where it is. */
    startControlProps?: ScrollerControlProps;
    /** Gives props to the control at the end, as `startControlProps` does. */
    endControlProps?: ScrollerControlProps;
    /** Takes the place of the chevron of the control at the start. */
    startControlIcon?: JSX.Element;
    /** Takes the place of the chevron of the control at the end. */
    endControlIcon?: JSX.Element;
    /** Keeps the control at the start in view, also where nothing waits on that side. */
    showStartControl?: boolean;
    /** Keeps the control at the end in view, also where nothing waits on that side. */
    showEndControl?: boolean;
    /** Lets a mouse drag the content, which then cannot be selected as text. `true` unless given. A drag that starts on a link or an image moves that instead, unless it has `draggable="false"`. */
    draggable?: boolean;
    /** Draws the two controls and their fades. `true` unless given. */
    withControls?: boolean;
  }
>;

const defaults = defaultsOf<ScrollerProps>(scrollerVariables)({
  draggable: true,
  scrollAmount: 200,
  withControls: true,
});

const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function Scroller(rawProps: ScrollerProps) {
  const props = withDefaults(defaults, rawProps);
  const { dir } = createDirection();
  const { root, part } = createParts(scrollerVariables, styles, props, {
    keep: [
      "children",
      "controlSize",
      "draggable",
      "endControlIcon",
      "endControlProps",
      "scrollAmount",
      "showEndControl",
      "showStartControl",
      "startControlIcon",
      "startControlProps",
      "withControls",
    ],
    variables: {
      "scroller-background-color": "edgeGradientColor",
      "scroller-control-size": () =>
        isNamedSize(props.controlSize) ? undefined : props.controlSize,
    },
    mod: () => sizeMod(props.controlSize),
  });
  const scroller = createScroller<HTMLDivElement>({
    draggable: () => props.draggable,
    scrollAmount: () => props.scrollAmount,
  });
  const elements: { root?: HTMLDivElement; start?: HTMLButtonElement; end?: HTMLButtonElement } =
    {};
  const [isRightToLeft, setRightToLeft] = createSignal(untrack(dir) === "rtl");
  const measureDirection = () => {
    if (elements.root === undefined) return;
    setRightToLeft(getComputedStyle(elements.root).direction === "rtl");
  };
  createEffect(() => props.dir ?? dir(), measureDirection);
  const showsStart = () => props.showStartControl === true || scroller.canScrollStart();
  const showsEnd = () => props.showEndControl === true || scroller.canScrollEnd();

  createEffect(
    () => ({ start: showsStart(), end: showsEnd() }),
    (shows) => {
      const focused = elements.root?.ownerDocument.activeElement;
      const hidden = (["start", "end"] as const).find(
        (side) => !shows[side] && focused !== undefined && focused === elements[side],
      );
      if (hidden === undefined) return;
      const other = hidden === "start" ? "end" : "start";
      if (shows[other]) elements[other]?.focus();
      else elements[hidden]?.blur();
    },
  );

  const uncover = (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
    const { currentTarget: container, target } = event;
    if (target === container || !(target instanceof Element)) return;
    if (!target.matches(":focus-visible")) return;
    const step = stepIntoTheClear(
      target.getBoundingClientRect(),
      container.getBoundingClientRect(),
      elements.start?.offsetWidth ?? 0,
    );
    if (step !== 0) container.scrollBy({ left: step });
  };

  return (
    <div
      {...root}
      ref={[
        untrack(() => root.ref) ?? [],
        (element: HTMLDivElement) => {
          elements.root = element;
        },
      ]}
    >
      <Show when={props.withControls}>
        <ScrollerControl
          position="start"
          label={isRightToLeft() ? "Scroll right" : "Scroll left"}
          shown={showsStart()}
          scroll={scroller.scrollStart}
          given={props.startControlProps}
          icon={props.startControlIcon}
          part={part}
          onElement={(element) => {
            elements.start = element;
          }}
        />
      </Show>
      <div
        role="presentation"
        {...part("container")}
        data-draggable={flag(props.draggable)}
        data-dragging={flag(scroller.isDragging())}
        ref={scroller.ref}
        onFocusIn={uncover}
        {...scroller.dragHandlers}
      >
        <div {...part("content")}>{props.children}</div>
      </div>
      <Show when={props.withControls}>
        <ScrollerControl
          position="end"
          label={isRightToLeft() ? "Scroll left" : "Scroll right"}
          shown={showsEnd()}
          scroll={scroller.scrollEnd}
          given={props.endControlProps}
          icon={props.endControlIcon}
          part={part}
          onElement={(element) => {
            elements.end = element;
          }}
        />
      </Show>
    </div>
  );
}

Scroller.classes = {
  root: stableClass("Scroller", "root"),
  container: stableClass("Scroller", "container"),
  content: stableClass("Scroller", "content"),
  control: stableClass("Scroller", "control"),
  chevron: stableClass("Scroller", "chevron"),
};
Scroller.extend = extend<ScrollerProps>;
Scroller.withProps = withProps(Scroller);
