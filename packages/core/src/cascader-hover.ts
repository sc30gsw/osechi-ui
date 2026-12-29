type Point = { readonly x: number; readonly y: number };

type Rect = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

/** @public */
export type CascaderSafeAreaPolygonOptions = {
  /** How far around the area the pointer may stray, in pixels. */
  buffer?: number;
  /** The next column also gives way when the pointer stops in the area or turns back. */
  requireIntent?: boolean;
};

const defaultBuffer = 8;
const restFor = 100;

const sideOf = (point: Point, from: Point, to: Point) =>
  (point.x - to.x) * (from.y - to.y) - (from.x - to.x) * (point.y - to.y);

export function isInTheSafeArea(point: Point, apex: Point, column: Rect, buffer: number): boolean {
  const isAfter = column.left >= apex.x - buffer;
  const near = isAfter ? column.left : column.right;
  const start = { x: apex.x + (isAfter ? -buffer : buffer), y: apex.y };
  const top = { x: near, y: column.top - buffer };
  const bottom = { x: near, y: column.bottom + buffer };
  const sides = [
    sideOf(point, start, top),
    sideOf(point, top, bottom),
    sideOf(point, bottom, start),
  ];
  return !(sides.some((side) => side < 0) && sides.some((side) => side > 0));
}

const pointOf = ({ clientX, clientY }: MouseEvent): Point => ({ x: clientX, y: clientY });

const isSame = (one: Point | undefined, other: Point) =>
  one !== undefined && one.x === other.x && one.y === other.y;

type Hovered = { readonly key: string; readonly level: number };

type HoverSetup<Item extends Hovered> = {
  readonly onHover: (item: Item) => void;
  readonly safeArea: () => boolean | CascaderSafeAreaPolygonOptions;
};

export function createCascaderHover<Item extends Hovered>({ onHover, safeArea }: HoverSetup<Item>) {
  let last: Point | undefined;
  let rested: Point | "anywhere" | undefined;
  let unmoved: Item | undefined;
  let towards:
    | { readonly apex: Point; readonly column: HTMLElement; readonly level: number }
    | undefined;
  let held: Item | undefined;
  let resting: ReturnType<typeof setTimeout> | undefined;

  const leaveTheArea = () => {
    clearTimeout(resting);
    towards = undefined;
    const item = held;
    held = undefined;
    return item;
  };
  const giveWay = () => {
    const item = leaveTheArea();
    if (item !== undefined) onHover(item);
  };
  const hover = (item: Item) => {
    if (towards !== undefined && item.level <= towards.level) {
      held = item;
      return;
    }
    leaveTheArea();
    onHover(item);
  };
  const followTheArea = (point: Point, before: Point | undefined) => {
    if (towards === undefined) return;
    const { buffer = defaultBuffer, requireIntent = true } = Object(safeArea());
    const { apex, column } = towards;
    const rect = column.getBoundingClientRect();
    const near = rect.left >= apex.x - buffer ? rect.left : rect.right;
    const turnsBack =
      before !== undefined && Math.abs(near - point.x) > Math.abs(near - before.x) + 1;
    clearTimeout(resting);
    if (!isInTheSafeArea(point, apex, rect, buffer) || (requireIntent && turnsBack)) {
      giveWay();
      return;
    }
    if (requireIntent) resting = setTimeout(giveWay, restFor);
  };

  return {
    columnsChanged: (byKeys: boolean) => {
      rested = byKeys ? "anywhere" : last;
      if (byKeys) leaveTheArea();
    },
    isHeldByTheKeys: () => rested === "anywhere",
    moved: (event: MouseEvent): boolean => {
      const point = pointOf(event);
      if (isSame(last, point)) return false;
      const before = last;
      last = point;
      if (before === undefined && rested === "anywhere") return false;
      rested = undefined;
      const item = unmoved;
      unmoved = undefined;
      followTheArea(point, before);
      if (item !== undefined) hover(item);
      return true;
    },
    entered: (item: Item, event: MouseEvent) => {
      if (rested === "anywhere" || isSame(rested, pointOf(event))) unmoved = item;
      else hover(item);
    },
    left: (item: Item, event: MouseEvent, next: HTMLElement | undefined) => {
      if (unmoved?.key === item.key) unmoved = undefined;
      if (held?.key === item.key) held = undefined;
      if (next === undefined || safeArea() === false) return;
      leaveTheArea();
      towards = { apex: pointOf(event), column: next, level: item.level };
    },
    stop: leaveTheArea,
  };
}
