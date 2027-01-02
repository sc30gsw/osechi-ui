import type { Rect } from "#/src/floating-placement.ts";
import type { FloatingSide } from "#/src/floating-position.ts";

type Point = { readonly x: number; readonly y: number };

type Edge = { readonly at: number; readonly from: number; readonly to: number };

const roundedAway = 1;

type FacingEdges = { readonly target: Edge; readonly panel: Edge };

const across = (box: Rect, at: number): Edge => ({ at, from: box.x, to: box.x + box.width });
const along = (box: Rect, at: number): Edge => ({ at, from: box.y, to: box.y + box.height });

const facingEdges: Readonly<Record<FloatingSide, (target: Rect, panel: Rect) => FacingEdges>> = {
  top: (target, panel) => ({
    target: across(target, target.y),
    panel: across(panel, panel.y + panel.height),
  }),
  bottom: (target, panel) => ({
    target: across(target, target.y + target.height),
    panel: across(panel, panel.y),
  }),
  left: (target, panel) => ({
    target: along(target, target.x),
    panel: along(panel, panel.x + panel.width),
  }),
  right: (target, panel) => ({
    target: along(target, target.x + target.width),
    panel: along(panel, panel.x),
  }),
};

const isWithin = (value: number, from: number, to: number) =>
  value >= Math.min(from, to) - roundedAway && value <= Math.max(from, to) + roundedAway;

function isOver(point: Point, box: Rect): boolean {
  return (
    isWithin(point.x, box.x, box.x + box.width) && isWithin(point.y, box.y, box.y + box.height)
  );
}

function isBetween(point: Point, target: Rect, panel: Rect, side: FloatingSide): boolean {
  const edges = facingEdges[side](target, panel);
  const isAcross = side === "top" || side === "bottom";
  const depth = isAcross ? point.y : point.x;
  const place = isAcross ? point.x : point.y;
  if (!isWithin(depth, edges.target.at, edges.panel.at)) return false;
  const gap = edges.panel.at - edges.target.at;
  const crossed = gap === 0 ? 0 : Math.min(1, Math.max(0, (depth - edges.target.at) / gap));
  const towards = (from: number, to: number) => from + (to - from) * crossed;
  return isWithin(
    place,
    towards(edges.target.from, edges.panel.from),
    towards(edges.target.to, edges.panel.to),
  );
}

export function keepsTheTooltip(
  point: Point,
  target: Rect,
  panel: Rect,
  side: FloatingSide,
): boolean {
  return isOver(point, panel) || isBetween(point, target, panel, side);
}
