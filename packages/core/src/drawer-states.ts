import { restOf, type DrawerSnapPoint } from "#/src/drawer-snap-points.ts";

export type SwipeStart = "starts" | "waits" | "gives-up";

export type SwipeMove = { readonly offset: number; readonly at: number; readonly speed: number };

type SwipeExtent = {
  readonly size: number;
  readonly threshold: number;
  readonly snapPoints: readonly DrawerSnapPoint[] | undefined;
};

export type SwipeEnd =
  | { readonly closes: true }
  | {
      readonly closes: false;
      readonly rest: number;
      readonly snapPoint: DrawerSnapPoint | undefined;
    };

const startsAfter = 6;
const flickSpeed = 0.5;
const flickCarriesFor = 100;
const speedLastsFor = 100;

export function swipeStart(toward: number, across: number, canGrow: boolean): SwipeStart {
  const along = Math.abs(toward);
  const aside = Math.abs(across);
  if (aside > startsAfter && aside > along) return "gives-up";
  if (along <= startsAfter || along <= aside) return "waits";
  return canGrow || toward > 0 ? "starts" : "waits";
}

export function swipeMoved(last: SwipeMove, rest: number, toward: number, at: number): SwipeMove {
  const offset = Math.max(0, rest + toward);
  const elapsed = at - last.at;
  return { offset, at, speed: elapsed > 0 ? (offset - last.offset) / elapsed : last.speed };
}

function nearestTo(
  offset: number,
  points: readonly DrawerSnapPoint[],
  size: number,
): DrawerSnapPoint {
  const [smallestFirst, ...others] = points.toSorted((a, b) => restOf(b, size) - restOf(a, size));
  if (smallestFirst === undefined) throw new Error("A Drawer with snap points has at least one.");
  const distance = (point: DrawerSnapPoint) => Math.abs(offset - restOf(point, size));
  return others.reduce(
    (nearest, point) => (distance(point) < distance(nearest) ? point : nearest),
    smallestFirst,
  );
}

export function swipeEnd(
  last: SwipeMove,
  releasedAt: number,
  { size, threshold, snapPoints }: SwipeExtent,
): SwipeEnd {
  const speed = releasedAt - last.at > speedLastsFor ? 0 : last.speed;
  const flicked = speed >= flickSpeed;
  if (snapPoints === undefined || snapPoints.length === 0) {
    const closes = last.offset > 0 && (flicked || last.offset >= threshold * size);
    return closes ? { closes } : { closes, rest: 0, snapPoint: undefined };
  }
  const projected = last.offset + speed * flickCarriesFor;
  const lowest = Math.max(...snapPoints.map((point) => restOf(point, size)));
  const past = projected > lowest + threshold * (size - lowest);
  const closes = size > 0 && (past || (flicked && projected > lowest));
  if (closes) return { closes };
  const snapPoint = nearestTo(projected, snapPoints, size);
  return { closes, rest: restOf(snapPoint, size), snapPoint };
}
