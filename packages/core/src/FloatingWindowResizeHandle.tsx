import { createDrag } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import { createEffect, onCleanup, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { useFloatingWindow } from "#/src/floating-window-context.ts";
import {
  afterResizeSignal,
  type FloatingWindowResize,
  type FloatingWindowResizeSignal,
} from "#/src/floating-window-resize-states.ts";
import { initialSize, limitsOf, resizableSides, sizeByKey } from "#/src/floating-window-size.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const resizes = "[data-resizes]";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    bottom: 0,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: null,
      '[data-resizes="both"]': "nwse-resize",
      '[data-resizes="width"]': "ew-resize",
      '[data-resizes="height"]': "ns-resize",
    },
    height: { default: "1.5rem", "@media (pointer: coarse)": "2.75rem" },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: "absolute",
    right: 0,
    userSelect: "none",
    width: { default: "1.5rem", "@media (pointer: coarse)": "2.75rem" },
    "::after": {
      borderBottomRightRadius: { default: 0, '[data-resizes="both"]': "0.25rem" },
      borderBottomStyle: { default: "solid", '[data-resizes="width"]': "none" },
      borderColor: {
        default: tokens["--osechi-color-muted"],
        [`${resizes}:hover`]: {
          default: null,
          "@media (hover: hover)": tokens["--osechi-color-text"],
        },
        "[data-resizing]": tokens["--osechi-color-text"],
      },
      borderRightStyle: { default: "solid", '[data-resizes="height"]': "none" },
      borderWidth: "0.125rem",
      bottom: "0.5rem",
      boxSizing: "border-box",
      content: { default: null, [`${resizes}:empty`]: '""' },
      height: {
        default: "0.5rem",
        "@media (pointer: coarse)": { default: "0.75rem", "[data-resizing]": "1rem" },
        "[data-resizing]": "0.75rem",
      },
      position: "absolute",
      right: "0.5rem",
      width: {
        default: "0.5rem",
        "@media (pointer: coarse)": { default: "0.75rem", "[data-resizing]": "1rem" },
        "[data-resizing]": "0.75rem",
      },
    },
  },
});

export type FloatingWindowResizeHandleProps = ElementProps<"div", typeof styles, { role?: never }>;

const defaults = defaultsOf<FloatingWindowResizeHandleProps>("FloatingWindowResizeHandle")({});

export function FloatingWindowResizeHandle(rawProps: FloatingWindowResizeHandleProps) {
  const props = withDefaults(defaults, rawProps);
  const floatingWindow = useFloatingWindow("FloatingWindow.ResizeHandle");
  const sides = () => resizableSides(floatingWindow.dimensions());
  const isResizable = () => sides().length > 0;
  const state: { resize: FloatingWindowResize; letGo: () => void } = {
    resize: "resting",
    letGo: () => undefined,
  };
  const take = (signal: FloatingWindowResizeSignal) => {
    const step = afterResizeSignal(state.resize, signal, untrack(isResizable));
    state.resize = step.resize;
    if (step.starts) floatingWindow.tellResizeStart();
    if (step.asked) floatingWindow.resizeTo(step.asked);
    return step;
  };
  const stopAndTellAfterTheUpdate = () => {
    if (take({ name: "stop" }).ends) queueMicrotask(() => untrack(floatingWindow.tellResizeEnd));
  };
  const drag = createDrag<HTMLDivElement>(
    ({ first, last, movement, cancel }) => {
      state.letGo = cancel;
      if (first) take({ name: "press", size: floatingWindow.measure() });
      else if (!last) take({ name: "move", by: movement });
      else if (take({ name: "stop" }).ends) floatingWindow.tellResizeEnd();
    },
    { enabled: isResizable },
  );
  createEffect(isResizable, (resizable) => {
    if (resizable) return;
    state.letGo();
    stopAndTellAfterTheUpdate();
  });
  onCleanup(stopAndTellAfterTheUpdate);
  const measuredSide = () => sides()[0];
  const limits = () => {
    const side = measuredSide();
    return side && limitsOf(floatingWindow.dimensions(), side);
  };
  const size = () => {
    const side = measuredSide();
    const given = limits();
    if (side === undefined || given === undefined) return undefined;
    const shown = floatingWindow.shownSize()[side] || initialSize(given);
    return shown === undefined ? undefined : Math.round(shown);
  };
  const { root } = createParts("FloatingWindowResizeHandle", styles, props, {
    keep: ["role"],
    mod: () => ({
      floatingWindowResizeHandle: true,
      resizes: sides().length === 2 ? "both" : measuredSide(),
      resizing: drag.active(),
    }),
    keptStyle: () => ({ "touch-action": "none" }),
    fallback: {
      "aria-label": () => "Resize window",
      "aria-orientation": () => (measuredSide() === "width" ? "vertical" : undefined),
      "aria-valuemax": () => limits()?.max,
      "aria-valuemin": () => limits()?.min,
      "aria-valuenow": size,
    },
  });
  return (
    <div
      {...root}
      role="separator"
      tabindex={props.tabindex ?? (isResizable() ? 0 : undefined)}
      ref={[drag.ref, untrack(() => root.ref) ?? []]}
      onMouseDown={keepsTheFocus(() => props.onMouseDown)}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        if (event.defaultPrevented) return;
        const asked = sizeByKey(floatingWindow.measure(), event, floatingWindow.dimensions());
        if (asked === undefined) return;
        event.preventDefault();
        floatingWindow.resizeTo(asked);
      }}
    />
  );
}

FloatingWindowResizeHandle.classes = { root: stableClass("FloatingWindowResizeHandle", "root") };
FloatingWindowResizeHandle.extend = extend<FloatingWindowResizeHandleProps>;
FloatingWindowResizeHandle.withProps = withProps(FloatingWindowResizeHandle);
