import { createMemo, onCleanup, untrack } from "solid-js";
import { createUncontrolled } from "#/src/create-uncontrolled.ts";
import { access } from "#/src/internal-access.ts";
import { createElementAttachmentWhen } from "#/src/internal-attachment.ts";
import { browserMethod } from "#/src/internal-browser-api.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import { sameItems, sameValue } from "#/src/internal-equal.ts";
import { disposeAll, handleEvent, watchEvents } from "#/src/internal-listener.ts";
import { isHtmlOrSvgElement, viewOf } from "#/src/internal-node.ts";
import {
  collapsedPane,
  expandedPane,
  type Grip,
  gripAfter,
  type GripSignal,
  type PanesChange,
  type PaneToggle,
  resizedPanes,
} from "#/src/internal-splitter-decisions.ts";
import {
  deltaToDefault,
  isCollapsed,
  keyOnHandle,
  type PanesResize,
  resolvedPanel,
  resolvedSize,
  type Ruler,
  shownSizes,
  type SplitterSizes,
  usesPixels,
} from "#/src/internal-splitter-sizes.ts";
import { createValue } from "#/src/internal-value.ts";
import type { SplitterOptions, SplitterReturn } from "#/src/types.ts";

type Orientation = "horizontal" | "vertical";

type Drag = {
  readonly handle: number;
  readonly element: Element;
  readonly start: number;
  readonly container: number;
  readonly ruler: Ruler | undefined;
  readonly from: SplitterSizes;
  lastMove?: PointerEvent;
  stop: () => void;
};

const defaultRem = 16;
const noHandle = -1;

function lengthOf(element: Element, orientation: Orientation): number {
  const { width, height } = element.getBoundingClientRect();
  return orientation === "horizontal" ? width : height;
}

function rootFontSize(element: Element): number {
  const style = viewOf(element)?.getComputedStyle(element.ownerDocument.documentElement);
  const size = Number.parseFloat(style?.fontSize ?? "");
  return size > 0 ? size : defaultRem;
}

function rulerOn(element: Element, orientation: Orientation): Ruler {
  return { container: lengthOf(element, orientation), rem: rootFontSize(element) };
}

function positionOf(event: PointerEvent, orientation: Orientation): number {
  return orientation === "horizontal" ? event.clientX : event.clientY;
}

export function createSplitterPanes<E extends Element>(
  options: SplitterOptions,
): SplitterReturn<E> {
  const panels = createMemo(() => access(options.panels));
  const orientation = () => access(options.orientation) ?? "horizontal";
  const defaultSizes = () => panels().map(({ defaultSize }) => defaultSize);
  const step = () => access(options.step) ?? 1;
  const shiftStep = () => access(options.shiftStep) ?? 10;

  const [held, setHeld] = createUncontrolled<SplitterSizes>({
    value: () => options.sizes?.(),
    finalValue: defaultSizes,
    onChange: (next) => options.onSizeChange?.(next),
  });
  const sizes = createMemo(() => (held().length === panels().length ? held() : defaultSizes()));
  const requested = createValue<{ sizes: SplitterSizes } | undefined>(undefined);
  const activeHandle = createValue(noHandle);
  const container: { element?: E } = {};
  const state: { grip?: Grip; drag?: Drag; beforeCollapse: SplitterSizes } = {
    beforeCollapse: untrack(defaultSizes),
  };

  const pixelMode = createMemo(() => usesPixels(panels(), [step(), shiftStep(), ...sizes()]));
  const measured = createValue<Ruler>({ container: 0, rem: defaultRem }, sameValue);
  const watchContainer = createElementAttachmentWhen<E, { element: E; orientation: Orientation }>(
    (config) =>
      observe("ResizeObserver", config.element, undefined, () => {
        measured.update(() => rulerOn(config.element, config.orientation));
      }),
    (element) => (element && pixelMode() ? { element, orientation: orientation() } : undefined),
  );

  const rulerNow = (): Ruler | undefined => {
    if (!untrack(pixelMode)) return undefined;
    const { element } = container;
    return element ? rulerOn(element, untrack(orientation)) : untrack(measured.get);
  };

  const latestSizes = (): SplitterSizes => {
    const { value } = requested.update((staged) => staged);
    const isStaged = value !== undefined && value !== untrack(requested.get);
    return isStaged ? value.sizes : untrack(sizes);
  };

  const request = (
    next: SplitterSizes | undefined,
    toggles: { before?: readonly PaneToggle[]; after?: readonly PaneToggle[] } = {},
  ) => {
    if (next === undefined || sameItems(next, latestSizes())) return;
    if (!requested.update(() => ({ sizes: next })).changed) return;
    const report = (toggled: readonly PaneToggle[] = []) => {
      for (const { index, collapsed } of toggled) options.onCollapseChange?.(index, collapsed);
    };
    report(toggles.before);
    setHeld(next);
    report(toggles.after);
  };

  const requestResize = ({ sizes: next, toggled }: PanesChange, from: SplitterSizes) => {
    if (toggled.some(({ collapsed }) => collapsed)) state.beforeCollapse = from;
    request(next, { before: toggled });
  };

  const collapse = (index: number) => {
    const from = latestSizes();
    const next = collapsedPane(from, untrack(panels), index, rulerNow());
    if (next !== undefined) state.beforeCollapse = from;
    request(next, { after: [{ index, collapsed: true }] });
  };

  const expand = (index: number) => {
    const before = state.beforeCollapse[index];
    const next = expandedPane(latestSizes(), untrack(panels), index, rulerNow(), before);
    request(next, { after: [{ index, collapsed: false }] });
  };

  const toggleCollapse = (index: number) => {
    const size = latestSizes()[index];
    if (size !== undefined && isCollapsed(size)) expand(index);
    else collapse(index);
  };

  const resizeAt = (handle: number): PanesResize | undefined => {
    const current = latestSizes();
    const ruler = rulerNow();
    const declared = untrack(panels);
    const between = declared[handle] !== undefined && declared[handle + 1] !== undefined;
    if (!between || ruler?.container === 0) return undefined;
    return { from: current, current, panels: declared, handle, ruler };
  };

  const reset = (handle: number) => {
    const resize = resizeAt(handle);
    if (resize === undefined) return;
    const withoutCollapsing = resize.panels.map((panel) => ({ ...panel, collapsible: false }));
    requestResize(
      resizedPanes({ ...resize, panels: withoutCollapsing }, deltaToDefault(resize), undefined),
      resize.from,
    );
  };

  const resizeTo = (drag: Drag, event: PointerEvent) => {
    const axis = untrack(orientation);
    const declared = untrack(panels);
    if (drag.container === 0 || declared.length !== drag.from.length) return;
    const isMirrored = axis === "horizontal" && untrack(() => access(options.dir)) === "rtl";
    const moved = (positionOf(event, axis) - drag.start) * (isMirrored ? -1 : 1);
    const delta = drag.ruler === undefined ? (moved / drag.container) * 100 : moved;
    const { from, handle, ruler } = drag;
    const resize = { from, current: latestSizes(), panels: declared, handle, ruler };
    requestResize(resizedPanes(resize, delta, options.redistribute), from);
  };

  const signalDrag = (signal: GripSignal, event?: PointerEvent, begin?: () => Drag) => {
    const { drag } = state;
    const next = gripAfter(state.grip, signal);
    state.grip = next.grip;
    if (drag !== undefined) {
      const to = next.resizesTo === "thisEvent" ? event : drag.lastMove;
      if (next.resizesTo !== "nothing" && to !== undefined) resizeTo(drag, to);
      if (next.ends) {
        state.drag = undefined;
        drag.stop();
        activeHandle.update(() => noHandle);
        options.onResizeEnd?.(drag.handle, [...latestSizes()]);
      }
    }
    if (!next.starts || begin === undefined) return;
    const begun = begin();
    state.drag = begun;
    activeHandle.update(() => begun.handle);
    options.onResizeStart?.(begun.handle);
  };

  const followPointer = (drag: Drag): (() => void) => {
    const { element } = drag;
    const view = viewOf(element);
    const page = element.ownerDocument;
    const frame = { pending: 0 };
    const signal = (kind: "move" | "release" | "cancel", event: PointerEvent) => {
      if (!element.isConnected) signalDrag({ kind: "letGo" });
      else signalDrag({ kind, pointer: event.pointerId }, event);
    };
    return disposeAll([
      () => view?.cancelAnimationFrame(frame.pending),
      watchEvents(page, ["pointermove"], (event) => {
        if (event.pointerId === state.grip?.pointer) drag.lastMove = event;
        signal("move", event);
        if (!state.grip?.moved || view === null) return;
        view.cancelAnimationFrame(frame.pending);
        frame.pending = view.requestAnimationFrame(() => signalDrag({ kind: "frame" }));
      }),
      watchEvents(page, ["pointerup"], (event) => signal("release", event)),
      watchEvents(page, ["pointercancel"], (event) => signal("cancel", event)),
      handleEvent(page, "selectstart", (event) => event.preventDefault()),
    ]);
  };

  const press = (handle: number, event: PointerEvent) => {
    const handleElement = event.currentTarget;
    const { element } = container;
    if (event.button !== 0 || element === undefined || !isHtmlOrSvgElement(handleElement)) return;
    signalDrag({ kind: "press", pointer: event.pointerId }, event, () => {
      const axis = untrack(orientation);
      const ruler = rulerNow();
      const drag: Drag = {
        handle,
        element: handleElement,
        start: positionOf(event, axis),
        container: ruler?.container ?? lengthOf(element, axis),
        ruler,
        from: latestSizes(),
        stop: () => undefined,
      };
      drag.stop = followPointer(drag);
      if (event.isTrusted) browserMethod(handleElement, "setPointerCapture")?.(event.pointerId);
      return drag;
    });
  };

  const pressKey = (handle: number, event: KeyboardEvent) => {
    const resize = resizeAt(handle);
    if (resize === undefined) return;
    const distance = untrack(event.shiftKey ? shiftStep : step);
    const action = keyOnHandle(
      {
        key: event.key,
        step: resolvedSize(distance, resize.ruler),
        horizontal: untrack(orientation) === "horizontal",
        rtl: untrack(() => access(options.dir)) === "rtl",
      },
      resize,
    );
    if (action === undefined) return;
    event.preventDefault();
    if (action.kind === "toggle") toggleCollapse(action.index);
    else if (action.delta !== 0) {
      requestResize(resizedPanes(resize, action.delta, options.redistribute), resize.from);
    }
  };

  const endWithoutOwner: BrowserCallback<[drag: Drag], void> = (drag) => {
    drag.stop();
    queueMicrotask(() => options.onResizeEnd?.(drag.handle, [...latestSizes()]));
  };

  onCleanup(() => {
    if (state.drag !== undefined) endWithoutOwner(state.drag);
  });

  return {
    ref: (element) => {
      container.element = element;
      watchContainer(element);
    },
    sizes,
    pixelMode,
    collapsed: createMemo(() => sizes().map(isCollapsed), { equals: sameItems }),
    activeHandle: activeHandle.get,
    getHandleProps: ({ index, disabled = false }) => {
      const isOff = disabled || access(options.enabled) === false;
      const ruler = pixelMode() ? measured.get() : undefined;
      const panel = panels()[index];
      const { min, max } = panel ? resolvedPanel(panel, ruler) : { min: 0, max: 0 };
      return {
        ref: (element) => {
          if (isOff && state.drag?.element === element) signalDrag({ kind: "letGo" });
        },
        role: "separator",
        "aria-orientation": orientation(),
        "aria-valuenow": Math.round(shownSizes(sizes(), ruler)[index] ?? 0),
        "aria-valuemin": Math.round(min),
        "aria-valuemax": Math.round(max),
        "aria-disabled": isOff ? "true" : undefined,
        tabindex: isOff ? -1 : 0,
        onPointerDown: (event) => {
          if (!isOff) press(index, event);
        },
        onKeyDown: (event) => {
          if (!isOff) pressKey(index, event);
        },
        onDblClick: () => {
          if (!isOff && untrack(() => access(options.resetOnDoubleClick)) !== false) reset(index);
        },
        "data-active": activeHandle.get() === index ? "" : undefined,
        "data-orientation": orientation(),
        "data-index": index,
        "data-disabled": isOff ? "" : undefined,
      };
    },
    setSizes: (next) => request([...next]),
    collapse,
    expand,
    toggleCollapse,
    reset,
  };
}
