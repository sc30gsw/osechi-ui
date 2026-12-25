import type { Edges, Flipping, Rect, Shifting } from "#/src/floating-placement.ts";
import { type FloatingPosition, isVertical } from "#/src/floating-position.ts";

/** @public */
export type FloatingPadding =
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

type Padded = {
  /** The least pixels between the dropdown and the edge of the page: one number for every edge, or a number for each, 0 for an edge that is left out. */
  padding?: FloatingPadding;
};

/** @public */
export type FloatingFlip = Padded & {
  /** On unless `false`: the dropdown flips when it runs off the page on the side it is on. */
  mainAxis?: boolean;
  /** On unless `false`: the dropdown also flips when it runs off the page along its target. `alignment` lets that change `start` and `end`, but not lead from above and below to beside the target. */
  crossAxis?: boolean | "alignment";
  /** The positions to try, in this order, in place of the opposite ones. */
  fallbackPlacements?: readonly FloatingPosition[];
  /** Where the dropdown goes when no position has room: the one it runs off the page least with `bestFit`, `position` with `initialPlacement`. `initialPlacement` unless given, and `bestFit` with `preventPositionChangeWhenVisible` false. */
  fallbackStrategy?: "bestFit" | "initialPlacement";
  /** Also tries the two sides across, the one at the `start` or the `end` of the page first. `none` unless given. */
  fallbackAxisSideDirection?: "none" | "start" | "end";
  /** On unless `false`: a position that ends in `start` or `end` also tries the other of the two. */
  flipAlignment?: boolean;
};

/** @public */
export type FloatingShift = Padded & {
  /** On unless `false`: the dropdown slides along its target. Off unless given while `width` is `target` and the dropdown is above or below. */
  mainAxis?: boolean;
  /** Off unless `true`: the dropdown also slides over its target to stay on the page. */
  crossAxis?: boolean;
};

/** @public */
export type FloatingRoom = {
  /** The width the dropdown has at its place, in pixels. */
  availableWidth: number;
  /** The height the dropdown has at its place, in pixels. */
  availableHeight: number;
  placement: FloatingPosition;
  rects: { reference: Rect; floating: Rect };
  elements: { reference: HTMLElement; floating: HTMLElement };
};

/** @public */
export type FloatingSize = Padded & {
  /** Called with the room each time the dropdown is placed, in place of writing its `max-width` and `max-height`. */
  apply?: (room: FloatingRoom) => void;
};

/** @public */
export type FloatingMiddlewares = {
  /** On unless `false`: the dropdown opens on the other side of its target when the side `position` names has no room and the other one has. Its padding is 0 unless given. */
  flip?: boolean | FloatingFlip;
  /** On unless `false`: a dropdown that would run off the page along its target slides back, and never past the target. Its padding is 5 unless given. */
  shift?: boolean | FloatingShift;
  /** Off unless `true`: on a target whose text wraps, the dropdown is placed beside one line of it instead of beside the box around all of them. */
  inline?: boolean;
  /** Off unless given: the dropdown is no wider and no higher than the room it has, by its `max-width` and `max-height`. Its padding is 0 unless given. */
  size?: boolean | FloatingSize;
};

function edgesOf(padding: FloatingPadding): Edges {
  if (typeof padding !== "number") return { top: 0, right: 0, bottom: 0, left: 0, ...padding };
  return { top: padding, right: padding, bottom: padding, left: padding };
}

function settingsOf<Settings extends object>(
  given: boolean | Settings | undefined,
): Settings | Record<never, never> | undefined {
  if (given === false || given === undefined) return undefined;
  return given === true ? {} : given;
}

export function flippingOf(
  given: FloatingMiddlewares["flip"] = true,
  keepsSide: boolean,
): Flipping | undefined {
  const settings: FloatingFlip | undefined = settingsOf(given);
  return (
    settings && {
      padding: edgesOf(settings.padding ?? 0),
      mainAxis: settings.mainAxis ?? true,
      crossAxis: settings.crossAxis ?? true,
      fallbacks: settings.fallbackPlacements,
      acrossFrom: settings.fallbackAxisSideDirection ?? "none",
      flipsAlignment: settings.flipAlignment ?? true,
      otherwise: settings.fallbackStrategy ?? (keepsSide ? "initialPlacement" : "bestFit"),
    }
  );
}

export function shiftingOf(
  given: FloatingMiddlewares["shift"] = true,
  asWideAsTarget: boolean,
): Shifting | undefined {
  const settings: FloatingShift | undefined = settingsOf(given);
  return (
    settings && {
      padding: edgesOf(settings.padding ?? 5),
      along: (side) => settings.mainAxis ?? !(asWideAsTarget && isVertical(side)),
      over: settings.crossAxis ?? false,
    }
  );
}

export function roomOf(
  given: FloatingMiddlewares["size"],
): { readonly padding: Edges } | undefined {
  const settings: FloatingSize | undefined = settingsOf(given);
  return settings && { padding: edgesOf(settings.padding ?? 0) };
}

export function applyOf(given: FloatingMiddlewares["size"]): FloatingSize["apply"] {
  return typeof given === "object" ? given.apply : undefined;
}
