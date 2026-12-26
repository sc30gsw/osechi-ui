import { createMemo, latest, onCleanup, untrack } from "solid-js";
import { createUncontrolled } from "#/src/create-uncontrolled.ts";
import { access, optionIfLoaded } from "#/src/internal-access.ts";
import { createElementAttachment, createElementAttachmentWhen } from "#/src/internal-attachment.ts";
import { browserMethod } from "#/src/internal-browser-api.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import { sameItems, sameValue } from "#/src/internal-equal.ts";
import { disposeAll, handleEvent, watchEvents } from "#/src/internal-listener.ts";
import { createLeaving } from "#/src/internal-leaving.ts";
import { isHtmlOrSvgElement, isNode, viewOf } from "#/src/internal-node.ts";
import {
  collapsedPane,
  expandedPane,
  type Grip,
  gripAfter,
  type GripSignal,
  type PaneMemory,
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
import type { SplitterOptions, SplitterPaneSize, SplitterReturn } from "#/src/types.ts";

type Orientation = "horizontal" | "vertical";

type Layout = { readonly id: number; readonly defaults: SplitterSizes };

type LaidSizes = { readonly sizes: SplitterSizes; readonly layout: number };

type Remembered = { readonly memory: PaneMemory; readonly layout: number };

type Drag = {
  readonly handle: number;
  readonly layout: number;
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

function newest<T>(read: () => T): T {
  return untrack(() => latest(read));
}

function capturePointer(
  handle: Element,
  pressed: PointerEvent,
  target: EventTarget | null,
): () => void {
  const capture = () => {
    if (!pressed.isTrusted || !handle.isConnected) return;
    browserMethod(handle, "setPointerCapture")?.(pressed.pointerId);
  };
  if (target === handle) {
    capture();
    return () => undefined;
  }
  const isPressed = ({ pointerId }: PointerEvent) => pointerId === pressed.pointerId;
  const lostItsPressedChild = () => isNode(target) && !target.isConnected;
  const isOutside = (event: PointerEvent) => !event.composedPath().includes(handle);
  return disposeAll([
    watchEvents(handle, ["pointerleave"], (event) => {
      if (isPressed(event)) capture();
    }),
    watchEvents(handle.ownerDocument, ["pointerover"], (event) => {
      if (isPressed(event) && lostItsPressedChild() && isOutside(event)) capture();
    }),
  ]);
}

export function createSplitterPanes<E extends Element>(
  options: SplitterOptions,
): SplitterReturn<E> {
  const panels = createMemo(() => access(options.panels));
  const orientation = () => access(options.orientation) ?? "horizontal";
  const step = () => access(options.step) ?? 1;
  const shiftStep = () => access(options.shiftStep) ?? 10;

  const orientationNow = () => optionIfLoaded(() => options.orientation) ?? "horizontal";
  const isMirroredNow = () =>
    orientationNow() === "horizontal" && optionIfLoaded(() => options.dir) === "rtl";
  const stepNow = () => optionIfLoaded(() => options.step) ?? 1;
  const shiftStepNow = () => optionIfLoaded(() => options.shiftStep) ?? 10;

  const layout = createMemo<Layout>((last) => {
    const defaults = panels().map(({ defaultSize }) => defaultSize);
    if (last?.defaults.length === defaults.length) return last;
    return { id: (last?.id ?? 0) + 1, defaults };
  });
  const sizesOf = (laid: LaidSizes | undefined): SplitterSizes => {
    const { id, defaults } = layout();
    const fits = laid?.layout === id && laid.sizes.length === defaults.length;
    return fits ? laid.sizes : defaults;
  };
  const [held, setHeld] = createUncontrolled<LaidSizes>({
    value: () => {
      const given = options.sizes?.();
      return given && { sizes: given, layout: layout().id };
    },
    onChange: (next) => untrack(() => options.onSizeChange?.(next.sizes)),
  });
  const sizes = createMemo(() => sizesOf(held()));
  const requested = createValue<{ sizes: SplitterSizes } | undefined>(undefined);
  const activeHandle = createValue(noHandle);
  const container: { element?: E } = {};
  const state: { grip?: Grip; drag?: Drag; memories: Map<number, Remembered> } = {
    memories: new Map(),
  };
  const leaving = createLeaving();

  const pixelMode = createMemo(() => usesPixels(panels(), [step(), shiftStep(), ...sizes()]));
  const measured = createValue<Ruler>({ container: 0, rem: defaultRem }, sameValue);
  const holdContainer = createElementAttachment<E, true>(
    (element) => {
      container.element = element;
      return () => {
        container.element = undefined;
      };
    },
    () => true,
  );
  const watchContainer = createElementAttachmentWhen<E, Orientation>(
    (element, axis) =>
      observe("ResizeObserver", element, undefined, () => {
        measured.update(() => rulerOn(element, axis));
      }),
    () => (pixelMode() ? orientation() : undefined),
  );

  const rulerFor = (used: readonly (SplitterPaneSize | undefined)[]): Ruler | undefined => {
    if (!usesPixels(newest(panels), [stepNow(), shiftStepNow(), ...used])) return undefined;
    const { element } = container;
    return element ? rulerOn(element, orientationNow()) : untrack(measured.get);
  };

  const laid = (next: SplitterSizes): LaidSizes => {
    const { id, defaults } = newest(layout);
    return { sizes: next, layout: next.length === defaults.length ? id : id + 1 };
  };

  const latestSizes = (): SplitterSizes => {
    const { value } = requested.update((staged) => staged);
    const isStaged = value !== undefined && value !== newest(requested.get);
    return isStaged ? value.sizes : newest(sizes);
  };

  const request = (
    next: SplitterSizes,
    toggles: { before?: readonly PaneToggle[]; after?: readonly PaneToggle[] } = {},
  ) => {
    if (leaving() || sameItems(next, latestSizes())) return;
    if (!requested.update(() => ({ sizes: next })).changed) return;
    const report = (toggled: readonly PaneToggle[] = []) => {
      for (const { index, collapsed } of toggled) {
        if (!leaving()) untrack(() => options.onCollapseChange?.(index, collapsed));
      }
    };
    report(toggles.before);
    setHeld(laid(next));
    report(toggles.after);
  };

  const remember = (memories: readonly PaneMemory[]) => {
    for (const memory of memories) {
      state.memories.set(memory.pane, { memory, layout: laid(memory.from).layout });
    }
  };

  const memoryOf = (index: number): PaneMemory | undefined => {
    const kept = state.memories.get(index);
    return kept?.layout === newest(layout).id ? kept.memory : undefined;
  };

  const requestResize = ({ sizes: next, toggled, remembered }: PanesChange) => {
    remember(remembered);
    request(next, { before: toggled });
  };

  const requestToggle = (change: PanesChange | undefined) => {
    if (change === undefined) return;
    remember(change.remembered);
    request(change.sizes, { after: change.toggled });
  };

  const collapse = (index: number) => {
    if (leaving()) return;
    const from = latestSizes();
    requestToggle(collapsedPane(from, newest(panels), index, rulerFor(from)));
  };

  const expand = (index: number) => {
    if (leaving()) return;
    const from = latestSizes();
    const memory = memoryOf(index);
    const ruler = rulerFor([...from, ...(memory?.from ?? [])]);
    requestToggle(expandedPane(from, newest(panels), index, ruler, memory));
  };

  const toggleCollapse = (index: number) => {
    if (leaving()) return;
    const size = latestSizes()[index];
    if (size !== undefined && isCollapsed(size)) expand(index);
    else collapse(index);
  };

  const resizeAt = (handle: number): PanesResize | undefined => {
    if (leaving()) return undefined;
    const current = latestSizes();
    const ruler = rulerFor(current);
    const declared = newest(panels);
    const between = declared[handle] !== undefined && declared[handle + 1] !== undefined;
    if (!between || ruler?.container === 0) return undefined;
    return { from: current, current, panels: declared, handle, ruler };
  };

  const redistributed = (resize: PanesResize, delta: number) =>
    untrack(() => resizedPanes(resize, delta, options.redistribute));

  const reset = (handle: number) => {
    const resize = resizeAt(handle);
    if (resize === undefined) return;
    const withoutCollapsing = resize.panels.map((panel) => ({ ...panel, collapsible: false }));
    requestResize(
      resizedPanes({ ...resize, panels: withoutCollapsing }, deltaToDefault(resize), undefined),
    );
  };

  const resizeTo = (drag: Drag, event: PointerEvent) => {
    const axis = orientationNow();
    const declared = newest(panels);
    if (drag.container === 0 || drag.layout !== untrack(layout).id) return;
    const moved = (positionOf(event, axis) - drag.start) * (isMirroredNow() ? -1 : 1);
    const delta = drag.ruler === undefined ? (moved / drag.container) * 100 : moved;
    const { from, handle, ruler } = drag;
    const current = latestSizes();
    if (current.length !== from.length || declared[handle + 1] === undefined) return;
    const resize = { from, current, panels: declared, handle, ruler };
    requestResize(redistributed(resize, delta));
  };

  const tellEnd = ({ handle }: Drag) => {
    untrack(() => options.onResizeEnd?.(handle, [...latestSizes()]));
  };

  const signalDrag = (signal: GripSignal, event?: PointerEvent, begin?: () => Drag) => {
    if (leaving()) return;
    const { drag } = state;
    const next = gripAfter(state.grip, signal);
    state.grip = next.grip;
    if (drag !== undefined) {
      const to = next.resizesTo === "thisEvent" ? event : drag.lastMove;
      if (next.resizesTo !== "nothing" && to !== undefined) resizeTo(drag, to);
      if (next.ends && !leaving()) {
        state.drag = undefined;
        drag.stop();
        activeHandle.update(() => noHandle);
        tellEnd(drag);
      }
    }
    if (leaving() || !next.starts || begin === undefined) return;
    const begun = begin();
    state.drag = begun;
    activeHandle.update(() => begun.handle);
    untrack(() => options.onResizeStart?.(begun.handle));
  };

  const followPointer = (drag: Drag, pressed: PointerEvent): (() => void) => {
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
      capturePointer(element, pressed, pressed.target),
    ]);
  };

  const press = (handle: number, event: PointerEvent) => {
    if (leaving()) return;
    const handleElement = event.currentTarget;
    const { element } = container;
    if (event.button !== 0 || element === undefined || !isHtmlOrSvgElement(handleElement)) return;
    const axis = orientationNow();
    const ruler = rulerFor(latestSizes());
    signalDrag({ kind: "press", pointer: event.pointerId }, event, () => {
      const drag: Drag = {
        handle,
        layout: untrack(layout).id,
        element: handleElement,
        start: positionOf(event, axis),
        container: ruler?.container ?? lengthOf(element, axis),
        ruler,
        from: latestSizes(),
        stop: () => undefined,
      };
      drag.stop = followPointer(drag, event);
      return drag;
    });
  };

  const pressKey = (handle: number, event: KeyboardEvent) => {
    const resize = resizeAt(handle);
    if (resize === undefined) return;
    const distance = event.shiftKey ? shiftStepNow() : stepNow();
    const action = keyOnHandle(
      {
        key: event.key,
        step: resolvedSize(distance, resize.ruler),
        horizontal: orientationNow() === "horizontal",
        rtl: isMirroredNow(),
      },
      resize,
    );
    if (action === undefined) return;
    event.preventDefault();
    if (action.kind === "toggle") toggleCollapse(action.index);
    else if (action.delta !== 0) requestResize(redistributed(resize, action.delta));
  };

  const endWithoutOwner: BrowserCallback<[drag: Drag], void> = (drag) => {
    drag.stop();
    queueMicrotask(() => tellEnd(drag));
  };

  onCleanup(() => {
    const { drag } = state;
    state.grip = undefined;
    state.drag = undefined;
    if (drag !== undefined) endWithoutOwner(drag);
  });

  return {
    ref: (element) => {
      holdContainer(element);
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
          if (isOff || leaving()) return;
          if (optionIfLoaded(() => options.resetOnDoubleClick) !== false) reset(index);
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
