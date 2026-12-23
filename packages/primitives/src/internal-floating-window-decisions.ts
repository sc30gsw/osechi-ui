import type { FloatingWindowEdges, FloatingWindowPosition } from "#/src/types.ts";

export type FloatingWindowSize = { readonly width: number; readonly height: number };

export type FloatingWindowRoom = {
  readonly viewport: FloatingWindowSize;
  readonly size: FloatingWindowSize;
  readonly offset: number;
  readonly constrained: boolean;
};

export type FloatingWindowGrab = {
  readonly position: FloatingWindowPosition;
  readonly hold: FloatingWindowPosition;
};

function between(value: number, low: number, high: number): number {
  return Math.min(Math.max(low, value), high);
}

function fromTheFarEdge(
  room: FloatingWindowRoom,
  side: "width" | "height",
  distance: number,
): number {
  return room.viewport[side] - room.size[side] - distance;
}

export function keptInRoom(
  position: FloatingWindowPosition,
  room: FloatingWindowRoom,
): FloatingWindowPosition {
  if (!room.constrained) return position;
  return {
    x: between(position.x, room.offset, fromTheFarEdge(room, "width", room.offset)),
    y: between(position.y, room.offset, fromTheFarEdge(room, "height", room.offset)),
  };
}

function edgeAsked(
  near: number | undefined,
  far: number | undefined,
  otherwise: number,
  whereFar: (distance: number) => number,
): number {
  return near ?? (far === undefined ? otherwise : whereFar(far));
}

export function positionAsked(
  edges: FloatingWindowEdges,
  otherwise: FloatingWindowPosition,
  room: FloatingWindowRoom,
): FloatingWindowPosition {
  const asked = {
    x: edgeAsked(edges.left, edges.right, otherwise.x, (distance) =>
      fromTheFarEdge(room, "width", distance),
    ),
    y: edgeAsked(edges.top, edges.bottom, otherwise.y, (distance) =>
      fromTheFarEdge(room, "height", distance),
    ),
  };
  return keptInRoom(asked, room);
}

export function draggedTo(
  grab: FloatingWindowGrab,
  pointer: FloatingWindowPosition,
  axis: "x" | "y" | undefined,
  room: FloatingWindowRoom,
): FloatingWindowPosition {
  const kept = keptInRoom({ x: pointer.x - grab.hold.x, y: pointer.y - grab.hold.y }, room);
  return {
    x: axis === "y" ? grab.position.x : kept.x,
    y: axis === "x" ? grab.position.y : kept.y,
  };
}
