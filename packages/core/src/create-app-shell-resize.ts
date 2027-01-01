import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import {
  afterSignal,
  type AppShellResizeSizes,
  type HeldSize,
  type ResizeLimits,
  type ResizeSignal,
  type ResizeState,
  type ResizeStep,
  sizeHeld,
} from "#/src/app-shell-resize-states.ts";
import { type AppShellSectionName, appShellSections } from "#/src/app-shell-sections.ts";

/** @public */
export type AppShellResizeSection = {
  /** The smallest size, in pixels as the section's `width` or `height` counts them. 0 without it. */
  min?: number;
  /** The largest size. The size of the viewport without it, and never more than that. */
  max?: number;
  /** Tells `onCollapseChange` that the user asks for less than this size, so that the app can hide the section. `min` does not hold the asked size back here. */
  collapseThreshold?: number;
  /** The `aria-label` of the handle. `Resize navbar`, `Resize aside`, `Resize header` or `Resize footer` without it. */
  label?: string;
};

/** @public */
export type AppShellResizeOptions = {
  readonly [Section in AppShellSectionName]?: MaybeAccessor<AppShellResizeSection | undefined>;
} & {
  /** The size of each section until the user or a command first changes it, such as one the app stored. */
  initialSizes?: MaybeAccessor<AppShellResizeSizes | undefined>;
  /** Called at each move of a drag, with the size of every section that has one of its own. */
  onResize?: (sizes: AppShellResizeSizes) => void;
  /** Called when the user lets go of a handle they moved, and at each key that resizes, at a limit too. A drag that is cancelled or whose handle leaves the page, a command and a double click do not call it. */
  onResizeEnd?: (sizes: AppShellResizeSizes) => void;
  /** Called when the user takes a section below its `collapseThreshold` or back over it, or cancels a drag that did so. */
  onCollapseChange?: (section: AppShellSectionName, collapsed: boolean) => void;
};

/** @public */
export type AppShellResizeSectionController = {
  /** Whether the user can resize the section. */
  readonly enabled: Accessor<boolean>;
  /** The size the section was given in place of its `width` or `height`, or `undefined` when it has none. A drag changes it when it ends. */
  readonly size: Accessor<number | undefined>;
  /** Whether a drag of the section is going on. */
  readonly active: Accessor<boolean>;
  readonly setSize: (size: number) => void;
  /** Gives the section its `width` or `height` again. */
  readonly reset: () => void;
};

/** @public */
export type AppShellResizeController = {
  readonly [Section in AppShellSectionName]: AppShellResizeSectionController;
} & {
  /** The size of every section that has one of its own. */
  readonly sizes: Accessor<AppShellResizeSizes>;
  readonly resetAll: () => void;
};

type ShellState = {
  readonly held: { readonly [Section in AppShellSectionName]?: HeldSize };
  readonly drag: ResizeState["drag"];
  readonly dragsEnded: number;
};

export type ResizeBoard = {
  readonly given: (section: AppShellSectionName) => AppShellResizeSection | undefined;
  readonly shown: (section: AppShellSectionName) => number | undefined;
  readonly isDragging: () => boolean;
  readonly dragsEnded: () => number;
  readonly isDragged: (section: AppShellSectionName) => boolean;
  readonly send: (section: AppShellSectionName, signal: ResizeSignal, viewport: number) => void;
};

const boards = new WeakMap<AppShellResizeController, ResizeBoard>();

export function boardOf(controller: AppShellResizeController): ResizeBoard {
  const board = boards.get(controller);
  if (board === undefined) {
    throw new Error(
      "Give AppShell the controller that createAppShellResize returned, not a copy of it.",
    );
  }
  return board;
}

/**
 * Lets the user resize the sections of an `AppShell`. Give what it returns to an `AppShell` as
 * `resize`. Each section named in the options gets a handle on its inner edge, which a pointer
 * drags, and which the arrow keys move by 10, or by 50 with Shift. Home and End go to `min` and
 * `max`, a double click gives the section its configured size again, and Escape ends a drag at the
 * size it started from.
 *
 * ```tsx
 * const resize = createAppShellResize({ navbar: { min: 200, max: 480 } });
 * return (
 *   <AppShell navbar={{ width: 300, breakpoint: "sm" }} resize={resize}>
 *     <AppShell.Navbar>Files</AppShell.Navbar>
 *     <AppShell.Main>Text</AppShell.Main>
 *   </AppShell>
 * );
 * ```
 * @public
 */
export function createAppShellResize(
  options: AppShellResizeOptions = {},
): AppShellResizeController {
  const [state, setState] = createSignal<ShellState>({ held: {}, drag: undefined, dragsEnded: 0 });
  const initial = () => access(options.initialSizes) ?? {};
  const given = (section: AppShellSectionName) => access(options[section]);
  const sizesIn = (held: ShellState["held"]): AppShellResizeSizes =>
    Object.fromEntries(
      appShellSections.flatMap((section) => {
        const size = sizeHeld(held[section], initial()[section]);
        return size === undefined ? [] : [[section, size]];
      }),
    );
  const sizes = createMemo(() => sizesIn(state().held));
  const limitsOf = (section: AppShellSectionName, viewport: number): ResizeLimits => {
    const { min = 0, max = viewport, collapseThreshold } = given(section) ?? {};
    return { min, max: Math.min(max, viewport), collapseThreshold };
  };
  const step = (section: AppShellSectionName, signal: ResizeSignal, limits: ResizeLimits) => {
    const taken: { step?: ResizeStep; state?: ShellState } = {};
    setState((before) => {
      taken.step = afterSignal(
        section,
        { held: before.held[section], drag: before.drag },
        signal,
        limits,
      );
      const { held, drag } = taken.step.state;
      const ends = before.drag !== undefined && drag === undefined;
      taken.state = {
        held: { ...before.held, [section]: held },
        drag,
        dragsEnded: before.dragsEnded + (ends ? 1 : 0),
      };
      return taken.state;
    });
    return taken;
  };
  const send: ResizeBoard["send"] = (section, signal, viewport) =>
    untrack(() => {
      const taken = step(section, signal, limitsOf(section, viewport));
      if (taken.step === undefined || taken.state === undefined) return;
      const { resize, collapse, end } = taken.step;
      const { held } = taken.state;
      const withSize = (size: number) => sizesIn({ ...held, [section]: size });
      if (resize !== undefined) options.onResize?.(withSize(resize));
      if (collapse !== undefined) options.onCollapseChange?.(section, collapse);
      if (end !== undefined) options.onResizeEnd?.(withSize(end));
    });
  const command = (section: AppShellSectionName, signal: ResizeSignal) =>
    send(section, signal, Number.POSITIVE_INFINITY);
  const isDragged = (section: AppShellSectionName) => state().drag?.section === section;
  const controllerOf = (section: AppShellSectionName): AppShellResizeSectionController => ({
    enabled: () => given(section) !== undefined,
    size: () => sizes()[section],
    active: () => isDragged(section),
    setSize: (to) => command(section, { name: "set", to }),
    reset: () => command(section, { name: "reset" }),
  });
  const controller: AppShellResizeController = {
    navbar: controllerOf("navbar"),
    aside: controllerOf("aside"),
    header: controllerOf("header"),
    footer: controllerOf("footer"),
    sizes,
    resetAll: () => {
      for (const section of appShellSections) command(section, { name: "reset" });
    },
  };
  boards.set(controller, {
    given,
    shown: (section) => {
      const { drag } = state();
      return (drag?.section === section ? drag.to : undefined) ?? sizes()[section];
    },
    isDragging: () => state().drag !== undefined,
    dragsEnded: () => state().dragsEnded,
    isDragged,
    send,
  });
  return controller;
}
