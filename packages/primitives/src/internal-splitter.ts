import { createEffect, createMemo, latest, onCleanup, untrack } from "solid-js";
import { createUncontrolled } from "#/src/create-uncontrolled.ts";
import { access, optionIfLoaded } from "#/src/internal-access.ts";
import { createElementAttachment, createElementAttachmentWhen } from "#/src/internal-attachment.ts";
import { browserMethod } from "#/src/internal-browser-api.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import { sameItems, sameValue } from "#/src/internal-equal.ts";
import { disposeAll, handleEvent, watchEvents } from "#/src/internal-listener.ts";
import { whenThePageShowsThis } from "#/src/internal-held-elements.ts";
import { createLeaving } from "#/src/internal-leaving.ts";
import { isHtmlOrSvgElement, isNode, viewOf } from "#/src/internal-node.ts";
import {
  collapsedPane,
  expandedPane,
  fittedPanes,
  type Grip,
  gripAfter,
  type GripSignal,
  type PaneMemory,
  panesAtEnd,
  type PanesChange,
  type PaneToggle,
  reachOfHandle,
  resetPanes,
  resizedPanes,
} from "#/src/internal-splitter-decisions.ts";
import {
  collapsedPanes,
  isCollapsed,
  keyOnHandle,
  type PanesResize,
  paneStyle,
  resolvedSize,
  type Ruler,
  shownPanes,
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
  readonly resize: PanesResize;
  readonly layout: number;
  readonly element: Element;
  readonly start: number;
  readonly axis: Orientation;
  readonly unitsPerPixel: number;
  grip: Grip;
  asked: SplitterSizes;
  owesFit: boolean;
  lastMove?: PointerEvent;
  stop: () => void;
};

const defaultRem = 16;
const noHandle = -1;
const noPointer = -1;

function lengthOf(element: Element, orientation: Orientation): number {
  const { width, height } = element.getBoundingClientRect();
  return orientation === "horizontal" ? width : height;
}

function lengthInFlow(handle: Element, orientation: Orientation): number {
  const style = viewOf(handle)?.getComputedStyle(handle);
  if (!style || style.position === "absolute" || style.position === "fixed") return 0;
  const margins =
    orientation === "horizontal"
      ? [style.marginLeft, style.marginRight]
      : [style.marginTop, style.marginBottom];
  return margins.reduce(
    (length, margin) => length + (Number.parseFloat(margin) || 0),
    lengthOf(handle, orientation),
  );
}

function rootFontSize(element: Element): number {
  const style = viewOf(element)?.getComputedStyle(element.ownerDocument.documentElement);
  const size = Number.parseFloat(style?.fontSize ?? "");
  return size > 0 ? size : defaultRem;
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
  const handles = new Map<number, Element>();
  const memories = new Map<number, Remembered>();
  const state: { drag?: Drag } = {};
  const leaving = createLeaving();

  const spaceForPanes = (element: E, axis: Orientation): number => {
    const inside = [...new Set(handles.values())].filter((handle) => element.contains(handle));
    const taken = inside.reduce((length, handle) => length + lengthInFlow(handle, axis), 0);
    return Math.max(0, lengthOf(element, axis) - taken);
  };
  const rulerOn = (element: E, axis: Orientation): Ruler => ({
    container: spaceForPanes(element, axis),
    rem: rootFontSize(element),
  });
  const isMirroredNow = (): boolean => {
    const { element } = container;
    if (orientationNow() !== "horizontal") return false;
    const given = optionIfLoaded(() => options.dir);
    if (given !== undefined || element === undefined) return given === "rtl";
    return viewOf(element)?.getComputedStyle(element).direction === "rtl";
  };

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
  const measure = (onlyChanges: boolean) => {
    const { element } = container;
    if (leaving() || element === undefined || !optionIfLoaded(() => pixelMode)) return;
    const ruler = rulerOn(element, orientationNow());
    if (measured.update(() => ruler).changed || !onlyChanges) fitTo(ruler);
  };
  const watchContainer = createElementAttachmentWhen<E, Orientation>(
    (element) => observe("ResizeObserver", element, undefined, () => measure(false)),
    () => (pixelMode() ? orientation() : undefined),
  );
  createEffect(layout, () => measure(false));
  const holdHandle = (index: number, element: Element) => {
    if (handles.get(index) === element) return;
    handles.set(index, element);
    whenThePageShowsThis(() => measure(true));
  };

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

  const request = (next: SplitterSizes, toggled: readonly PaneToggle[] = []) => {
    if (leaving() || sameItems(next, latestSizes())) return;
    const asked = { sizes: next };
    if (!requested.update(() => asked).changed) return;
    for (const { index, collapsed } of toggled) {
      if (!leaving()) untrack(() => options.onCollapseChange?.(index, collapsed));
    }
    if (requested.update((staged) => staged).value === asked) setHeld(laid(next));
  };

  const memoryOf = (index: number): PaneMemory | undefined => {
    const kept = memories.get(index);
    return kept?.layout === newest(layout).id ? kept.memory : undefined;
  };

  const requestChange = (change: PanesChange | undefined) => {
    if (change === undefined) return;
    for (const toggle of change.toggled) {
      if (!toggle.collapsed) continue;
      const { memory } = toggle;
      memories.set(toggle.index, { memory, layout: laid(memory.from).layout });
    }
    request(change.sizes, change.toggled);
  };

  const fitTo = (ruler: Ruler) => {
    if (ruler.container === 0) return;
    if (state.drag) state.drag.owesFit = true;
    else request(fittedPanes(latestSizes(), newest(panels), ruler));
  };

  const collapse = (index: number) => {
    if (leaving()) return;
    const from = latestSizes();
    requestChange(collapsedPane(from, newest(panels), index, rulerFor(from)));
  };

  const expand = (index: number) => {
    if (leaving()) return;
    const from = latestSizes();
    const memory = memoryOf(index);
    const ruler = rulerFor([...from, ...(memory?.from ?? [])]);
    requestChange(expandedPane(from, newest(panels), index, ruler, memory));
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

  const requestResize = (resize: PanesResize, delta: number) => {
    requestChange(untrack(() => resizedPanes(resize, delta, options.redistribute)));
  };

  const reset = (handle: number) => {
    const resize = resizeAt(handle);
    if (resize) requestChange(resetPanes(resize));
  };

  const tellEnd = ({ resize }: Drag) => {
    untrack(() => options.onResizeEnd?.(resize.handle, [...latestSizes()]));
  };

  const endWithoutOwner: BrowserCallback<[drag: Drag], void> = (drag) => {
    queueMicrotask(() => tellEnd(drag));
  };

  const resizeTo = (drag: Drag, delta: number) => {
    if (drag.layout !== newest(layout).id) return;
    const { resize, asked: current } = drag;
    const declared = newest(panels);
    const isMeasured = resize.ruler !== undefined || !usesPixels(declared, []);
    const change = untrack(() =>
      resizedPanes(
        { ...resize, current, panels: isMeasured ? declared : resize.panels },
        delta,
        options.redistribute,
      ),
    );
    drag.asked = change.sizes;
    requestChange(change);
  };

  const letGoOf = (drag: Drag, isTold: boolean) => {
    state.drag = undefined;
    drag.stop();
    activeHandle.update(() => noHandle);
    if (drag.owesFit && !leaving()) fitTo(newest(measured.get));
    if (isTold) (leaving() ? endWithoutOwner : tellEnd)(drag);
  };

  const signalDrag = (
    drag: Drag,
    kind: Exclude<GripSignal["kind"], "press">,
    at?: PointerEvent,
  ) => {
    if (leaving() || state.drag !== drag) return;
    const position = at ? positionOf(at, drag.axis) : drag.start;
    const delta = (position - drag.start) * drag.unitsPerPixel;
    const pointer = at?.pointerId ?? noPointer;
    const next = gripAfter(drag.grip, { kind, pointer, isAway: delta !== 0 });
    drag.grip = next.grip ?? { ...drag.grip, resizing: next.ends };
    if (next.starts) untrack(() => options.onResizeStart?.(drag.resize.handle));
    const isHeld = () => state.drag === drag;
    if (next.resizes && !leaving() && isHeld()) resizeTo(drag, delta);
    if (next.grip === undefined && isHeld()) letGoOf(drag, next.ends);
  };

  const followPointer = (drag: Drag, pressed: PointerEvent): (() => void) => {
    const { element } = drag;
    const view = viewOf(element);
    const page = element.ownerDocument;
    const frame = { pending: 0 };
    const signal = (kind: "move" | "release" | "cancel", event: PointerEvent) => {
      signalDrag(drag, element.isConnected ? kind : "letGo", event);
    };
    return disposeAll([
      () => view?.cancelAnimationFrame(frame.pending),
      watchEvents(page, ["pointermove"], (event) => {
        if (event.pointerId === drag.grip.pointer) drag.lastMove = event;
        signal("move", event);
        if (!drag.grip.waits || view === null) return;
        view.cancelAnimationFrame(frame.pending);
        frame.pending = view.requestAnimationFrame(() => signalDrag(drag, "frame", drag.lastMove));
      }),
      watchEvents(page, ["pointerup"], (event) => signal("release", event)),
      watchEvents(page, ["pointercancel"], (event) => signal("cancel", event)),
      watchEvents(element, ["lostpointercapture"], (event) => {
        if (event.target === element) signal("cancel", event);
      }),
      handleEvent(page, "selectstart", (event) => event.preventDefault()),
      capturePointer(element, pressed, pressed.target),
    ]);
  };

  const press = (handle: number, event: PointerEvent) => {
    if (leaving()) return;
    const element = event.currentTarget;
    if (event.button !== 0 || container.element === undefined || !isHtmlOrSvgElement(element)) {
      return;
    }
    const held = state.drag;
    const { grip, ends } = gripAfter(held?.grip, {
      kind: "press",
      pointer: event.pointerId,
      isAway: false,
    });
    if (grip === undefined || grip === held?.grip) return;
    if (held) letGoOf(held, ends);
    const resize = resizeAt(handle);
    if (resize === undefined || leaving()) return;
    const axis = orientationNow();
    const space = spaceForPanes(container.element, axis);
    const perPixel = resize.ruler ? 1 : space && 100 / space;
    const drag: Drag = {
      resize,
      layout: newest(layout).id,
      element,
      start: positionOf(event, axis),
      axis,
      unitsPerPixel: isMirroredNow() ? -perPixel : perPixel,
      grip,
      asked: resize.from,
      owesFit: false,
      stop: () => undefined,
    };
    state.drag = drag;
    drag.stop = followPointer(drag, event);
    activeHandle.update(() => handle);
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
    else if (action.kind === "resize") requestResize(resize, action.delta);
    else requestChange(untrack(() => panesAtEnd(resize, action.end, options.redistribute)));
  };

  onCleanup(() => {
    const { drag } = state;
    state.drag = undefined;
    drag?.stop();
    if (drag?.grip.resizing) endWithoutOwner(drag);
  });

  const collapsed = createMemo(() => collapsedPanes(panels(), sizes()), { equals: sameItems });
  createEffect(collapsed, (panes) => {
    for (const index of memories.keys()) if (!panes[index]) memories.delete(index);
  });

  return {
    ref: (element) => {
      holdContainer(element);
      watchContainer(element);
    },
    sizes,
    pixelMode,
    collapsed,
    activeHandle: activeHandle.get,
    getHandleProps: ({ index, disabled = false }) => {
      const isOff = disabled || access(options.enabled) === false;
      const ruler = pixelMode() ? measured.get() : undefined;
      const panes = shownPanes(sizes(), panels(), ruler);
      const { min, max } = reachOfHandle(panes, index, options.redistribute);
      return {
        ref: (element) => {
          holdHandle(index, element);
          if (isOff && state.drag?.element === element) signalDrag(state.drag, "letGo");
        },
        role: "separator",
        "aria-orientation": orientation() === "horizontal" ? "vertical" : "horizontal",
        "aria-valuenow": Math.round(panes.sizes[index] ?? 0),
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
    getPaneStyle: (index) => paneStyle(sizes()[index] ?? 0, pixelMode()),
    setSizes: (next) => request([...next]),
    collapse,
    expand,
    toggleCollapse,
    reset,
  };
}
