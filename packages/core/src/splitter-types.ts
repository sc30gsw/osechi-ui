import type { JSX } from "@solidjs/web";
import type { BoxProps } from "#/src/Box.tsx";

/** @public */
export type SplitterPaneSize = number | `${number}%` | `${number}px` | `${number}rem`;

/** @public */
export type SplitterRedistributeInput = {
  /** The sizes before the resize, in percentages, or in pixels once a size or a step is in `px` or `rem`. */
  sizes: number[];
  /** The panes, in the unit of `sizes`. */
  panels: readonly {
    readonly defaultSize: number;
    readonly min: number;
    readonly max: number;
    readonly collapsible: boolean;
    readonly collapseThreshold: number;
  }[];
  /** The handle that moves, between the panes `handleIndex` and `handleIndex + 1`. */
  handleIndex: number;
  /** How far it moves, in the unit of `sizes`. A positive one grows the pane before the handle. */
  delta: number;
};

/** @public */
export type SplitterRedistribute =
  | "nearest"
  | "equal"
  | ((input: SplitterRedistributeInput) => readonly number[]);

/** @public */
export type SplitterHandleProps = Omit<
  BoxProps,
  "children" | "component" | "ref" | "renderRoot" | "role"
> & {
  /** Draws the thumb on this handle, or leaves it out. The `withHandle` of the splitter unless given. */
  withHandle?: boolean;
  /** Turns this handle off: no drag, no key, no double click, and no place in the tab order. */
  disabled?: boolean;
} & Readonly<Record<`data-${string}`, unknown>>;

/** @public */
export type SplitterHandleIcon = string | number | boolean | null | (() => JSX.Element);

/** @public */
export type SplitterApi = {
  /** The size of each pane, in the unit of its `defaultSize` until `sizes` or `setSizes` gives it another. */
  sizes: () => readonly SplitterPaneSize[];
  /** Whether each pane is collapsed. */
  collapsed: () => readonly boolean[];
  /** The handle that is dragged, or `-1`. */
  activeHandle: () => number;
  /** Whether a resize is computed in pixels, because a size or a step is in `px` or `rem`. */
  pixelMode: () => boolean;
  /** Asks for these sizes, one for each pane. */
  setSizes: (sizes: readonly SplitterPaneSize[]) => void;
  /** Collapses a `collapsible` pane. */
  collapse: (paneIndex: number) => void;
  /** Gives a collapsed pane the size it had, or its `defaultSize`. */
  expand: (paneIndex: number) => void;
  /** Collapses an open pane, and expands a collapsed one. */
  toggleCollapse: (paneIndex: number) => void;
  /** Gives the two panes of a handle their default ratio. */
  reset: (handleIndex: number) => void;
};

export type SplitterPanel = {
  readonly defaultSize: SplitterPaneSize;
  readonly min: SplitterPaneSize | undefined;
  readonly max: SplitterPaneSize | undefined;
  readonly collapsible: boolean | undefined;
  readonly collapseThreshold: SplitterPaneSize | undefined;
};

export type SplitterSizing = Pick<SplitterApi, "collapsed" | "sizes"> & {
  readonly getPaneStyle: (paneIndex: number) => JSX.CSSProperties;
};
