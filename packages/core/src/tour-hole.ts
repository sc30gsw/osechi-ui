import type { Rect } from "#/src/floating-placement.ts";

/** @public */
export type TourTargetRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export type Hole = Rect & { readonly radius: number };

export function holeAround(rect: TourTargetRect, padding: number, radius: number): Hole {
  const width = Math.max(0, rect.width + padding * 2);
  const height = Math.max(0, rect.height + padding * 2);
  return {
    x: rect.left - padding,
    y: rect.top - padding,
    width,
    height,
    radius: Math.max(0, Math.min(radius, width / 2, height / 2)),
  };
}

export function lineAround({ x, y, width, height, radius }: Hole) {
  return {
    x: x - 0.5,
    y: y - 0.5,
    width: width + 1,
    height: height + 1,
    rx: radius === 0 ? 0 : radius + 0.5,
  };
}

const farOut = 100_000;
const everywhere = `M${-farOut} ${-farOut}H${farOut}V${farOut}H${-farOut}Z`;

export function pathAround(hole: Hole | undefined): string {
  if (hole === undefined) return everywhere;
  const { x, y, width, height, radius } = hole;
  const [right, bottom] = [width - radius * 2, height - radius * 2];
  const corner = (across: number, down: number) => `a${radius} ${radius} 0 0 1 ${across} ${down}`;
  return [
    everywhere,
    `M${x + radius} ${y}`,
    `h${right}`,
    corner(radius, radius),
    `v${bottom}`,
    corner(-radius, radius),
    `h${-right}`,
    corner(-radius, -radius),
    `v${-bottom}`,
    corner(radius, -radius),
    "Z",
  ].join("");
}
