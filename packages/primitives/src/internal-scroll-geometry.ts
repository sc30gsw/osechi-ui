const dragThreshold = 5;

export function isADrag(walked: number): boolean {
  return Math.abs(walked) > dragThreshold;
}

export type ScrollableSides = { readonly canScrollStart: boolean; readonly canScrollEnd: boolean };

export function scrollableSides(fromStart: number, room: number): ScrollableSides {
  return { canScrollStart: fromStart > 1, canScrollEnd: fromStart < room - 1 };
}

export function nearestTo(offset: number, tops: readonly number[]): number {
  return tops.reduce(
    (nearest, top, index) =>
      nearest !== -1 && Math.abs(tops[nearest] - offset) < Math.abs(top - offset) ? nearest : index,
    -1,
  );
}

export function isAtTheEnd({
  scrollTop,
  clientHeight,
  scrollHeight,
}: Readonly<Record<"scrollTop" | "clientHeight" | "scrollHeight", number>>): boolean {
  return (
    scrollTop > 0 && scrollHeight > clientHeight && scrollTop + clientHeight >= scrollHeight - 1
  );
}

export type ScrollAxis = "x" | "y";

export type ScrollAlignment = "start" | "end" | "center";

export type Placement = {
  readonly axis: ScrollAxis;
  readonly alignment: ScrollAlignment;
  readonly offset: number;
  readonly isList: boolean;
  readonly fromStart: number;
  readonly targetSize: number;
  readonly viewSize: number;
};

function slackOf(placed: Placement): number {
  return placed.axis === "x" ? placed.targetSize : 0;
}

export function distanceTo(placed: Placement): number {
  if (placed.fromStart === 0) return 0;
  if (placed.alignment === "center") {
    return placed.fromStart - placed.viewSize / 2 + placed.targetSize / 2;
  }
  if (placed.alignment === "start") {
    const distance = placed.fromStart - placed.offset;
    return placed.isList && distance > slackOf(placed) ? 0 : distance;
  }
  const distance = placed.fromStart + placed.offset - placed.viewSize + placed.targetSize;
  return placed.isList && distance < -slackOf(placed) ? 0 : distance;
}

export function easeInOutQuad(progress: number): number {
  return progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;
}
