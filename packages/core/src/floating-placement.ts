import {
  alignOf,
  type FloatingAlign,
  type FloatingPosition,
  type FloatingSide,
  isVertical,
  oppositeOf,
  positionOf,
  sideOf,
} from "#/src/floating-position.ts";

export type Rect = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type Size = { readonly width: number; readonly height: number };

type Point = { readonly x: number; readonly y: number };

type Axis = "x" | "y";

type Padded = { readonly padding: number };

type Offsets = {
  readonly mainAxis: number;
  readonly crossAxis: number;
  readonly alignmentAxis?: number | null;
};

export type Wanted = {
  readonly anchor: Rect;
  readonly lines?: readonly Rect[];
  readonly size: Size;
  readonly inner: Size;
  readonly viewport: Rect;
  readonly position: FloatingPosition;
  readonly offset: Offsets;
  readonly flip?: Padded & { readonly fallback: "best-fit" | "wanted" };
  readonly shift?: Padded & { readonly along: (side: FloatingSide) => boolean };
  readonly arrow?: Padded & { readonly size: number };
  readonly room?: Padded;
  readonly rightToLeft: boolean;
};

export type Placement = Point & {
  readonly position: FloatingPosition;
  readonly room: Size | undefined;
};

type Overflow = Readonly<Record<FloatingSide, number>>;

type Tried = {
  readonly position: FloatingPosition;
  readonly overflows: readonly [ahead: number, near: number, far: number];
};

const lengthOf = { x: "width", y: "height" } as const satisfies Record<Axis, keyof Size>;

const alongAxis = (side: FloatingSide): Axis => (isVertical(side) ? "x" : "y");

const clamped = (least: number, value: number, most: number) =>
  Math.max(least, Math.min(value, most));

const moved = (point: Point, axis: Axis, by: number): Point => ({
  ...point,
  [axis]: point[axis] + by,
});

const otherAlign = (align: FloatingAlign): FloatingAlign => (align === "start" ? "end" : "start");

function besideTheAnchor(wanted: Wanted, position: FloatingPosition): Point {
  const { anchor, size, rightToLeft } = wanted;
  const side = sideOf(position);
  const align = alignOf(position);
  const middle = {
    x: anchor.x + anchor.width / 2 - size.width / 2,
    y: anchor.y + anchor.height / 2 - size.height / 2,
  };
  const centred = {
    top: { ...middle, y: anchor.y - size.height },
    bottom: { ...middle, y: anchor.y + anchor.height },
    left: { ...middle, x: anchor.x - size.width },
    right: { ...middle, x: anchor.x + anchor.width },
  }[side];
  if (align === undefined) return centred;
  const axis = alongAxis(side);
  const length = lengthOf[axis];
  const towardsTheEnd = (align === "end") === (rightToLeft && isVertical(side)) ? -1 : 1;
  return moved(centred, axis, ((anchor[length] - size[length]) / 2) * towardsTheEnd);
}

function offsetBy(wanted: Wanted, position: FloatingPosition, point: Point): Point {
  const { offset, rightToLeft } = wanted;
  const side = sideOf(position);
  const align = alignOf(position);
  const main = offset.mainAxis * (side === "top" || side === "left" ? -1 : 1);
  const across =
    align !== undefined && typeof offset.alignmentAxis === "number"
      ? offset.alignmentAxis * (align === "end" ? -1 : 1)
      : offset.crossAxis;
  return isVertical(side)
    ? { x: point.x + across * (rightToLeft ? -1 : 1), y: point.y + main }
    : { x: point.x + main, y: point.y + across };
}

function overflowAt({ size, viewport }: Wanted, point: Point, padding: number): Overflow {
  return {
    top: viewport.y - point.y + padding,
    bottom: point.y + size.height - viewport.y - viewport.height + padding,
    left: viewport.x - point.x + padding,
    right: point.x + size.width - viewport.x - viewport.width + padding,
  };
}

function sidesAcross(wanted: Wanted, position: FloatingPosition): [FloatingSide, FloatingSide] {
  const { anchor, size, rightToLeft } = wanted;
  const align = alignOf(position);
  const axis = alongAxis(sideOf(position));
  const length = lengthOf[axis];
  const startIsNear = align === (axis === "x" && rightToLeft ? "end" : "start");
  const free: FloatingSide =
    axis === "x" ? (startIsNear ? "right" : "left") : startIsNear ? "bottom" : "top";
  const first = anchor[length] > size[length] ? oppositeOf(free) : free;
  return [first, oppositeOf(first)];
}

function candidatesOf(position: FloatingPosition): readonly FloatingPosition[] {
  const side = sideOf(position);
  const align = alignOf(position);
  const across = oppositeOf(side);
  if (align === undefined) return [position, across];
  const other = otherAlign(align);
  return [position, positionOf(side, other), positionOf(across, align), positionOf(across, other)];
}

const totalOverflow = ({ overflows }: Tried) =>
  overflows.reduce((total, each) => total + Math.max(0, each), 0);

function positionWithRoom(wanted: Wanted): FloatingPosition {
  const { flip, position } = wanted;
  if (flip === undefined) return position;
  const tried: Tried[] = [];
  for (const candidate of candidatesOf(position)) {
    const seen = anchoredAt(wanted, candidate);
    const over = overflowAt(
      seen,
      offsetBy(seen, candidate, besideTheAnchor(seen, candidate)),
      flip.padding,
    );
    const [near, far] = sidesAcross(seen, candidate);
    const overflows = [over[sideOf(candidate)], over[near], over[far]] as const;
    if (overflows.every((each) => each <= 0)) return candidate;
    tried.push({ position: candidate, overflows });
  }
  const [withRoomAhead] = tried
    .filter(({ overflows: [ahead] }) => ahead <= 0)
    .toSorted((one, other) => one.overflows[1] - other.overflows[1]);
  if (withRoomAhead !== undefined) return withRoomAhead.position;
  if (flip.fallback === "wanted") return position;
  const [best] = tried.toSorted((one, other) => totalOverflow(one) - totalOverflow(other));
  return best?.position ?? position;
}

function shiftedIntoView(wanted: Wanted, position: FloatingPosition, point: Point): Point {
  const { shift, anchor, size, viewport } = wanted;
  const side = sideOf(position);
  if (shift?.along(side) !== true) return point;
  const axis = alongAxis(side);
  const length = lengthOf[axis];
  const inView = clamped(
    viewport[axis] + shift.padding,
    point[axis],
    viewport[axis] + viewport[length] - size[length] - shift.padding,
  );
  return {
    ...point,
    [axis]: clamped(anchor[axis] - size[length], inView, anchor[axis] + anchor[length]),
  };
}

function reachedByTheArrow(wanted: Wanted, position: FloatingPosition, point: Point): Point {
  const { arrow, anchor, size, inner } = wanted;
  if (arrow === undefined || alignOf(position) === undefined) return point;
  const axis = alongAxis(sideOf(position));
  const length = lengthOf[axis];
  const toTheMiddle = anchor[axis] + anchor[length] / 2 - point[axis] - size[length] / 2;
  const padding = Math.min(arrow.padding, inner[length] / 2 - arrow.size / 2 - 1);
  const pointing = inner[length] / 2 - arrow.size / 2 + toTheMiddle;
  const held = clamped(padding, pointing, inner[length] - arrow.size - padding);
  const reaches = pointing === held || anchor[length] / 2 - padding - arrow.size / 2 >= 0;
  return reaches ? point : moved(point, axis, pointing - held);
}

function freeEdgeOf(position: FloatingPosition, rightToLeft: boolean): FloatingSide {
  const align = alignOf(position);
  if (!isVertical(sideOf(position))) return align === "end" ? "top" : "bottom";
  return align === (rightToLeft ? "start" : "end") ? "left" : "right";
}

function roomAt(wanted: Wanted, position: FloatingPosition, point: Point): Size | undefined {
  const { room, size, viewport, shift } = wanted;
  if (room === undefined) return undefined;
  const over = overflowAt(wanted, point, room.padding);
  const side = sideOf(position);
  const along = lengthOf[alongAxis(side)];
  const ahead = along === "width" ? "height" : "width";
  const most = {
    width: viewport.width - 2 * room.padding,
    height: viewport.height - 2 * room.padding,
  };
  const [near, far] = isVertical(side)
    ? (["left", "right"] as const)
    : (["top", "bottom"] as const);
  const fromTheMiddle = () => size[along] - 2 * Math.max(over[near], over[far]);
  const fromItsEnd = () =>
    Math.min(size[along] - over[freeEdgeOf(position, wanted.rightToLeft)], most[along]);
  const alongTheSide = () => {
    if (shift?.along(side) === true) return most[along];
    return shift === undefined && alignOf(position) === undefined ? fromTheMiddle() : fromItsEnd();
  };
  const inFront = Math.min(size[ahead] - over[side], most[ahead]);
  return isVertical(side)
    ? { width: alongTheSide(), height: inFront }
    : { width: inFront, height: alongTheSide() };
}

function around(rects: readonly Rect[]): Rect {
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  return {
    x,
    y,
    width: Math.max(...rects.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...rects.map((rect) => rect.y + rect.height)) - y,
  };
}

function linesOf(rects: readonly Rect[]): readonly Rect[] {
  const lines: Rect[][] = [];
  let before: Rect | undefined;
  for (const rect of rects.toSorted((one, other) => one.y - other.y)) {
    const line = lines.at(-1);
    if (line === undefined || before === undefined || rect.y - before.y > before.height / 2) {
      lines.push([rect]);
    } else line.push(rect);
    before = rect;
  }
  return lines.map(around);
}

function anchoredAt(wanted: Wanted, position: FloatingPosition): Wanted {
  const lines = linesOf(wanted.lines ?? []);
  const [first, last] = [lines.at(0), lines.at(-1)];
  if (first === undefined || last === undefined) return wanted;
  if (first === last) return { ...wanted, anchor: first };
  const side = sideOf(position);
  const box = around(lines);
  if (isVertical(side)) {
    const { x, width } = side === "top" ? first : last;
    return { ...wanted, anchor: { ...box, x, width } };
  }
  const right = box.x + box.width;
  const reaching = around(
    lines.filter((line) => (side === "left" ? line.x === box.x : line.x + line.width === right)),
  );
  return { ...wanted, anchor: { ...box, y: reaching.y, height: reaching.height } };
}

export function placementOf(wanted: Wanted): Placement {
  const position = positionWithRoom(wanted);
  const seen = anchoredAt(wanted, position);
  const beside = shiftedIntoView(
    seen,
    position,
    offsetBy(seen, position, besideTheAnchor(seen, position)),
  );
  const reached = reachedByTheArrow(seen, position, beside);
  const point = reached === beside ? beside : shiftedIntoView(seen, position, reached);
  return { ...point, position, room: roomAt(seen, position, point) };
}

export type AnchoredAt = {
  readonly side: FloatingSide;
  readonly align: FloatingAlign | "center";
  readonly sideOffset: number;
  readonly alignOffset: number;
};

export function anchoredOffsets(
  { anchor, size, rightToLeft }: Pick<Wanted, "anchor" | "size" | "rightToLeft">,
  { position, x, y }: Placement,
): AnchoredAt {
  const side = sideOf(position);
  const align = alignOf(position);
  const axis = alongAxis(side);
  const length = lengthOf[axis];
  const at = { x, y }[axis];
  const sideOffset = {
    top: anchor.y - size.height - y,
    bottom: y - anchor.y - anchor.height,
    left: anchor.x - size.width - x,
    right: x - anchor.x - anchor.width,
  }[side];
  if (align === undefined) {
    const middle = anchor[axis] + anchor[length] / 2 - size[length] / 2;
    return { side, align: "center", sideOffset, alignOffset: at - middle };
  }
  const fromTheNearEdge = (align === "start") !== (rightToLeft && isVertical(side));
  return {
    side,
    align,
    sideOffset,
    alignOffset: fromTheNearEdge
      ? at - anchor[axis]
      : anchor[axis] + anchor[length] - size[length] - at,
  };
}
