import { createSplitter } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import { isServer, type JSX } from "@solidjs/web";
import { children, createMemo, For, runWithOwner, Show, untrack } from "solid-js";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  isPlacedPane,
  type PlacedPane,
  SplitterContext,
  type SplitterPart,
} from "#/src/splitter-context.ts";
import { SplitterHandle } from "#/src/splitter-handle.tsx";
import type {
  SplitterApi,
  SplitterHandleIcon,
  SplitterHandleProps,
  SplitterPaneSize,
  SplitterRedistribute,
} from "#/src/splitter-types.ts";
import { splitterVariables } from "#/src/Splitter.variables.ts";
import { SplitterPane } from "#/src/SplitterPane.tsx";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const vertical = '[data-orientation="vertical"]';
const usable = ":not([data-disabled])";
const pressed = "[data-active]";
const bar = "[data-bar]";
const mouse = "@media (hover: hover)";
const touch = "@media (pointer: coarse)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const lineSize = "var(--splitter-line-size)";
const beyondTheLine = `min(0px, calc((${lineSize} - ${targetSize.minimum}) / 2))`;
const thumbWidth = "0.75rem";
const thumbLength = "3.75rem";
const barWidth = "0.25rem";
const barLength = "1.5rem";
const lineColor = `var(--splitter-handle-color, ${tokens["--osechi-color-border"]})`;
const darker = (share: string) =>
  `color-mix(in oklab, ${lineColor}, ${tokens["--osechi-color-text"]} ${share})`;

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    isolation: "isolate",
  },
  handle: {
    "--splitter-bar-color": {
      default: `var(--splitter-handle-color, ${tokens["--osechi-color-muted"]})`,
      [`:hover${usable}`]: { default: null, [mouse]: tokens["--osechi-color-text"] },
      [pressed]: tokens["--osechi-color-text"],
    },
    "--splitter-reach": { default: "-0.3125rem", [touch]: beyondTheLine },
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    backgroundColor: {
      default: lineColor,
      [`:hover${usable}`]: {
        default: null,
        [mouse]: { default: darker("30%"), [forcedColors]: "CanvasText" },
      },
      [pressed]: darker("60%"),
      [forcedColors]: { default: "CanvasText", [pressed]: "Highlight" },
    },
    cursor: {
      default: "default",
      [usable]: { default: "col-resize", [vertical]: "row-resize" },
    },
    display: "flex",
    flexBasis: lineSize,
    flexGrow: 0,
    flexShrink: 0,
    justifyContent: "center",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.flush,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: "relative",
    touchAction: { default: "none", "[data-disabled]": "auto" },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "background-color", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    zIndex: 1,
    "::before": {
      content: '""',
      insetBlock: { default: 0, [vertical]: "var(--splitter-reach)" },
      insetInline: { default: "var(--splitter-reach)", [vertical]: 0 },
      position: "absolute",
    },
  },
  thumb: {
    "--splitter-reach": {
      default: "-0.375rem",
      [bar]: "-0.625rem",
      [touch]: { default: "-1.0625rem", [bar]: "-1.25rem" },
    },
    "--splitter-reach-along": { default: "0", [bar]: "-1.0625rem" },
    alignItems: "center",
    backgroundColor: {
      default: tokens["--osechi-color-raised"],
      [pressed]: tokens["--osechi-color-default-hover"],
      [bar]: { default: "transparent", [pressed]: "transparent" },
    },
    borderColor: { default: tokens["--osechi-color-border"], [bar]: "transparent" },
    borderRadius: tokens["--osechi-radius-xl"],
    borderStyle: "solid",
    borderWidth: { default: "0.0625rem", [bar]: 0 },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-muted"],
      [`:hover${usable}`]: { default: null, [mouse]: tokens["--osechi-color-text"] },
      [pressed]: tokens["--osechi-color-text"],
      [bar]: "var(--splitter-bar-color, inherit)",
    },
    display: "flex",
    flexShrink: 0,
    height: {
      default: thumbLength,
      [vertical]: thumbWidth,
      [bar]: { default: barLength, [vertical]: barWidth },
    },
    justifyContent: "center",
    position: "absolute",
    transform: {
      default: "none",
      [pressed]: { default: "scale(0.95)", [reducedMotion]: "none" },
    },
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: { default: "transform, background-color, color", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: {
      default: thumbWidth,
      [vertical]: thumbLength,
      [bar]: { default: barWidth, [vertical]: barLength },
    },
    "::before": {
      content: '""',
      insetBlock: { default: "var(--splitter-reach-along)", [vertical]: "var(--splitter-reach)" },
      insetInline: { default: "var(--splitter-reach)", [vertical]: "var(--splitter-reach-along)" },
      position: "absolute",
    },
  },
});

export type SplitterProps = ElementProps<
  "div",
  typeof styles,
  {
    /** `horizontal` puts the panes side by side, `vertical` one above the other. */
    orientation?: "horizontal" | "vertical";
    /** The sizes of the panes, one for each. Giving them makes the splitter controlled: a resize only asks for new ones by `onSizeChange`. */
    sizes?: readonly SplitterPaneSize[];
    /** Called when a drag, a key, a double click or a command asks for other sizes, and when a size, a `min` or a `max` in `px` or `rem` makes the panes change to fit the room. Gives the size of every pane, each in the unit it has now. */
    onSizeChange?: (sizes: readonly SplitterPaneSize[]) => void;
    /** Called when a drag first moves its handle. */
    onResizeStart?: (handleIndex: number) => void;
    /** Called when the drag ends, with the sizes it leaves. */
    onResizeEnd?: (handleIndex: number, sizes: readonly SplitterPaneSize[]) => void;
    /** Called when a pane collapses or expands by a drag, a key, a double click, or a command of `splitterRef` other than `setSizes`. */
    onCollapseChange?: (paneIndex: number, collapsed: boolean) => void;
    /** Where a growing pane takes its room from, only its neighbour unless given. `nearest` goes on to the panes behind the neighbour once it is at its `min`, `equal` takes the same from every pane on that side, and a function returns the new sizes. */
    redistribute?: SplitterRedistribute;
    /** How far an arrow key moves a handle, 1 percent unless given: a number or a `%` of the splitter, or a `px` or `rem` length. */
    step?: SplitterPaneSize;
    /** How far an arrow key moves a handle while Shift is pressed, 10 percent unless given. */
    shiftStep?: SplitterPaneSize;
    /** The thickness of the line between two panes, a number of pixels or any CSS length. */
    lineSize?: VariableProp<typeof splitterVariables, "splitter-line-size">;
    /** The colour of the line between two panes: a key of the theme's `colors` or any CSS colour, that of a border unless given. The bar takes a given colour too. */
    handleColor?: VariableProp<typeof splitterVariables, "splitter-handle-color">;
    /** The thumb on each handle. `bar` is a small bar, `dots` a raised thumb with six dots. */
    handleVariant?: "bar" | "dots";
    /** Drawn in a raised thumb on each handle, in place of the bar or the dots: text, a number, or a function that returns an element, called for each handle. `null` leaves the raised thumb empty. */
    handleIcon?: SplitterHandleIcon;
    /** Draws a thumb on each handle. Without it the line stays, and can still be dragged. */
    withHandle?: boolean;
    /** Gives the two panes beside a handle their default ratio when it is double-clicked. */
    resetOnDoubleClick?: boolean;
    /** Gives the props of each handle, called with its index, or nothing for a handle that needs none. Give each a name by `aria-label`; without one, a handle takes the `aria-label` of the pane before it. `preventDefault` in its `onPointerDown`, `onKeyDown` or `onDblClick` keeps the splitter from acting. */
    getHandleProps?: (index: number) => SplitterHandleProps | undefined;
    /** Given the functions that read and change the sizes from code, before the panes are drawn. The server does not call it. */
    splitterRef?: (splitter: SplitterApi) => void;
    /** Two or more `Splitter.Pane`. Anything else is left out. Put a `Loading` or an `Errored` inside a pane, not around it: the server leaves out a pane that has one between it and the splitter. */
    children?: JSX.Element;
  },
  SplitterPart
>;

const defaults = defaultsOf<SplitterProps>(splitterVariables)({
  orientation: "horizontal",
  lineSize: 1,
  handleVariant: "bar",
  withHandle: true,
  resetOnDoubleClick: true,
});

const rootVariables = rootVariablesOf(splitterVariables, defaults, {
  variables: {
    "splitter-line-size": "lineSize",
    "splitter-handle-color": "handleColor",
  },
});

export function Splitter(rawProps: SplitterProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const given = children(() => (
    <SplitterContext
      value={{
        carried: carrierOf("Splitter", props, theme, { passesUnstyled: true }),
        placeOf: (key) => panes().findIndex((pane) => pane.key() === key),
        splitter: () => splitter,
      }}
    >
      {props.children}
    </SplitterContext>
  ));
  const panes = createMemo((): readonly PlacedPane[] => given.toArray().filter(isPlacedPane));
  const splitter = createSplitter<HTMLDivElement>({
    panels: () => panes().map(({ panel }) => panel()),
    orientation: () => props.orientation,
    sizes: () => props.sizes,
    step: () => props.step,
    shiftStep: () => props.shiftStep,
    resetOnDoubleClick: () => props.resetOnDoubleClick,
    onSizeChange: (sizes) => props.onSizeChange?.(sizes),
    onResizeStart: (handle) => props.onResizeStart?.(handle),
    onResizeEnd: (handle, sizes) => props.onResizeEnd?.(handle, sizes),
    onCollapseChange: (pane, collapsed) => props.onCollapseChange?.(pane, collapsed),
    get redistribute() {
      return props.redistribute;
    },
  });
  const { root, part } = createParts(splitterVariables, styles, props, {
    drawnByComponents: ["handle"],
    keep: [
      "children",
      "getHandleProps",
      "handleIcon",
      "handleVariant",
      "onCollapseChange",
      "onResizeEnd",
      "onResizeStart",
      "onSizeChange",
      "orientation",
      "redistribute",
      "resetOnDoubleClick",
      "shiftStep",
      "sizes",
      "splitterRef",
      "step",
      "withHandle",
    ],
    ...rootVariables,
    mod: () => ({ orientation: props.orientation }),
  });
  const givesSplitter = untrack(() => props.splitterRef);
  if (!isServer) runWithOwner(null, () => untrack(() => givesSplitter?.(splitter)));

  const handles = createMemo((): readonly SplitterHandleProps[] =>
    panes()
      .slice(1)
      .map((_, index) => props.getHandleProps?.(index) ?? {}),
  );
  return (
    <div {...root} ref={[untrack(() => props.ref) ?? [], splitter.ref]}>
      <For each={panes()}>
        {(pane, place) => (
          <>
            <Show when={place() > 0}>
              <SplitterHandle
                part={part}
                given={handles()[place() - 1] ?? {}}
                handling={splitter.getHandleProps({
                  index: place() - 1,
                  disabled: handles()[place() - 1]?.disabled,
                })}
                pane={panes()[place() - 1]}
                icon={props.handleIcon}
                variant={props.handleVariant}
                withHandle={props.withHandle}
                unstyled={props.unstyled}
              />
            </Show>
            {pane.element()}
          </>
        )}
      </For>
    </div>
  );
}

Splitter.Pane = SplitterPane;
Splitter.classes = {
  root: stableClass("Splitter", "root"),
  pane: stableClass("Splitter", "pane"),
  handle: stableClass("Splitter", "handle"),
  thumb: stableClass("Splitter", "thumb"),
};
Splitter.varsResolver = varsResolverOf(splitterVariables, defaults, rootVariables);
Splitter.extend = extend<SplitterProps>;
Splitter.withProps = withProps(Splitter);
