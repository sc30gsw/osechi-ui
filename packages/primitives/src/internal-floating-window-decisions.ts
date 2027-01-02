import type { FloatingWindowEdges, FloatingWindowPosition } from "#/src/types.ts";

type FloatingWindowSize = { readonly width: number; readonly height: number };

export type FloatingWindowRoom = {
  readonly viewport: FloatingWindowSize;
  readonly size: FloatingWindowSize;
  readonly offset: number;
  readonly constrained: boolean;
};

function between(value: number, near: number, far: number): number {
  return Math.max(near, Math.min(value, far));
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
  return near ?? (typeof far === "number" ? whereFar(far) : otherwise);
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

export function movedTo(
  from: FloatingWindowPosition,
  asked: FloatingWindowPosition,
  axis: "x" | "y" | undefined,
  room: FloatingWindowRoom,
): FloatingWindowPosition {
  const alongTheAxis = {
    x: axis === "y" ? from.x : asked.x,
    y: axis === "x" ? from.y : asked.y,
  };
  return keptInRoom(alongTheAxis, room);
}

function arrowOf(key: string): FloatingWindowPosition | undefined {
  switch (key) {
    case "ArrowLeft":
      return { x: -1, y: 0 };
    case "ArrowRight":
      return { x: 1, y: 0 };
    case "ArrowUp":
      return { x: 0, y: -1 };
    case "ArrowDown":
      return { x: 0, y: 1 };
    default:
      return undefined;
  }
}

export function askedByKey(
  from: FloatingWindowPosition,
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey">,
): FloatingWindowPosition | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const arrow = arrowOf(event.key);
  const step = event.shiftKey ? 50 : 10;
  return arrow && { x: from.x + arrow.x * step, y: from.y + arrow.y * step };
}
