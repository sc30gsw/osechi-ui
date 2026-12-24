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

export type Edges = Readonly<Record<FloatingSide, number>>;

export type Flipping = {
  readonly padding: Edges;
  readonly mainAxis: boolean;
  readonly crossAxis: boolean | "alignment";
  readonly fallbacks: readonly FloatingPosition[] | undefined;
  readonly acrossFrom: "none" | FloatingAlign;
  readonly flipsAlignment: boolean;
  readonly otherwise: "bestFit" | "initialPlacement";
};

export type Shifting = {
  readonly padding: Edges;
  readonly along: (side: FloatingSide) => boolean;
  readonly over: boolean;
};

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
  readonly flip?: Flipping;
  readonly shift?: Shifting;
  readonly arrow?: { readonly size: number; readonly padding: number };
  readonly room?: { readonly padding: Edges };
  readonly rightToLeft: boolean;
};

export type Placement = Point & {
  readonly position: FloatingPosition;
  readonly room: Size | undefined;
};

type Tried = {
  readonly position: FloatingPosition;
  readonly overflows: readonly number[];
};

const lengthOf = { x: "width", y: "height" } as const satisfies Record<Axis, keyof Size>;

const alongAxis = (side: FloatingSide): Axis => (isVertical(side) ? "x" : "y");

const comesFirst = (side: FloatingSide) => side === "left" || side === "top";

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
  const main = offset.mainAxis * (comesFirst(side) ? -1 : 1);
  const across =
    align !== undefined && typeof offset.alignmentAxis === "number"
      ? offset.alignmentAxis * (align === "end" ? -1 : 1)
      : offset.crossAxis;
  return isVertical(side)
    ? { x: point.x + across * (rightToLeft ? -1 : 1), y: point.y + main }
    : { x: point.x + main, y: point.y + across };
}

function overflowAt({ size, viewport }: Wanted, point: Point, padding: Edges): Edges {
  return {
    top: viewport.y - point.y + padding.top,
    bottom: point.y + size.height - viewport.y - viewport.height + padding.bottom,
    left: viewport.x - point.x + padding.left,
    right: point.x + size.width - viewport.x - viewport.width + padding.right,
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

function sidesBeside(wanted: Wanted, first: FloatingAlign): readonly FloatingSide[] {
  const vertical = isVertical(sideOf(wanted.position));
  const near = vertical ? "left" : "top";
  const startsNear = (first === "start") !== (vertical && wanted.rightToLeft);
  return startsNear ? [near, oppositeOf(near)] : [oppositeOf(near), near];
}

function candidatesOf(
  wanted: Wanted,
  { fallbacks, flipsAlignment, acrossFrom }: Flipping,
): readonly FloatingPosition[] {
  const { position } = wanted;
  if (fallbacks !== undefined) return [position, ...fallbacks];
  const side = sideOf(position);
  const align = alignOf(position);
  const opposite = oppositeOf(side);
  const beside = acrossFrom === "none" ? [] : sidesBeside(wanted, acrossFrom);
  if (align === undefined || !flipsAlignment) {
    return [position, ...[opposite, ...beside].map((each) => positionOf(each, align))];
  }
  const other = otherAlign(align);
  return [
    position,
    positionOf(side, other),
    positionOf(opposite, align),
    positionOf(opposite, other),
    ...beside.map((each) => positionOf(each, align)),
    ...beside.map((each) => positionOf(each, other)),
  ];
}

const totalOverflow = ({ overflows }: Tried) =>
  overflows.reduce((total, each) => total + Math.max(0, each), 0);

const isBeside = (one: FloatingPosition, other: FloatingPosition) =>
  isVertical(sideOf(one)) !== isVertical(sideOf(other));

function mayTry(tried: readonly Tried[], next: FloatingPosition, wanted: Wanted): boolean {
  const { flip, position } = wanted;
  if (flip?.crossAxis !== "alignment" || !isBeside(next, position)) return true;
  return tried.every((one) => isBeside(one.position, position) || one.overflows[0] > 0);
}

function overflowsAt(wanted: Wanted, position: FloatingPosition, flip: Flipping): number[] {
  const seen = anchoredAt(wanted, position);
  const point = offsetBy(seen, position, besideTheAnchor(seen, position));
  const over = overflowAt(seen, point, flip.padding);
  return [
    ...(flip.mainAxis ? [over[sideOf(position)]] : []),
    ...(flip.crossAxis === false ? [] : sidesAcross(seen, position).map((side) => over[side])),
  ];
}

function positionWithRoom(wanted: Wanted): FloatingPosition {
  const { flip, position } = wanted;
  if (flip === undefined) return position;
  const tried: Tried[] = [];
  for (const candidate of candidatesOf(wanted, flip)) {
    if (!mayTry(tried, candidate, wanted)) break;
    const overflows = overflowsAt(wanted, candidate, flip);
    if (overflows.every((each) => each <= 0)) return candidate;
    tried.push({ position: candidate, overflows });
  }
  const [withRoomAhead] = tried
    .filter(({ overflows: [ahead] }) => ahead <= 0)
    .toSorted((one, other) => one.overflows[1] - other.overflows[1]);
  if (withRoomAhead !== undefined) return withRoomAhead.position;
  if (flip.otherwise === "initialPlacement") return position;
  const [best] = tried
    .filter(
      (one) =>
        flip.acrossFrom === "none" ||
        !isBeside(one.position, position) ||
        isVertical(sideOf(one.position)),
    )
    .toSorted((one, other) => totalOverflow(one) - totalOverflow(other));
  return best?.position ?? position;
}

function shiftedIntoView(wanted: Wanted, position: FloatingPosition, point: Point): Point {
  const { shift, anchor, size, viewport, offset } = wanted;
  if (shift === undefined) return point;
  const side = sideOf(position);
  const kept = (axis: Axis, slides: boolean, least: number, most: number) => {
    const length = lengthOf[axis];
    const before = axis === "x" ? "left" : "top";
    const inView = slides
      ? clamped(
          viewport[axis] + shift.padding[before],
          point[axis],
          viewport[axis] + viewport[length] - size[length] - shift.padding[oppositeOf(before)],
        )
      : point[axis];
    return clamped(
      anchor[axis] - size[length] + least,
      inView,
      anchor[axis] + anchor[length] + most,
    );
  };
  const along = alongAxis(side);
  const over = along === "x" ? "y" : "x";
  const away = offset.mainAxis * (comesFirst(side) ? -1 : 1);
  const [least, most] = comesFirst(side) ? [away, 0] : [0, away];
  return {
    ...point,
    [along]: kept(along, shift.along(side), 0, 0),
    [over]: kept(over, shift.over, least, most),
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
    width: viewport.width - room.padding.left - room.padding.right,
    height: viewport.height - room.padding.top - room.padding.bottom,
  };
  const near = isVertical(side) ? "left" : "top";
  const far = oppositeOf(near);
  const fromTheMiddle = () => size[along] - 2 * Math.max(over[near], over[far]);
  const fromItsEnd = () =>
    Math.min(size[along] - over[freeEdgeOf(position, wanted.rightToLeft)], most[along]);
  const alongTheSide = () => {
    if (shift?.along(side) === true) return most[along];
    return shift === undefined && alignOf(position) === undefined ? fromTheMiddle() : fromItsEnd();
  };
  const inFront =
    shift?.over === true ? most[ahead] : Math.min(size[ahead] - over[side], most[ahead]);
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
