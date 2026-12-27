export type SnapPoint = number | `${number}%` | `${number}px`;

const fraction = (value: number) => Math.min(1, Math.max(0, value));

type SnapLength =
  | { readonly unit: "part"; readonly value: number }
  | { readonly unit: "pixels"; readonly value: number };

function lengthOf(point: SnapPoint): SnapLength {
  const value = typeof point === "number" ? point : Number.parseFloat(point);
  if (Number.isNaN(value)) return { unit: "part", value: 1 };
  if (typeof point === "string" && point.trim().endsWith("%")) {
    return { unit: "part", value: fraction(value / 100) };
  }
  if (typeof point === "number" && point <= 1) return { unit: "part", value: fraction(point) };
  return { unit: "pixels", value: Math.max(0, value) };
}

export function restOf(point: SnapPoint, size: number): number {
  const { unit, value } = lengthOf(point);
  return unit === "part" ? (1 - value) * size : Math.max(0, size - value);
}

export function cssRestOf(point: SnapPoint, size: string): string {
  const { unit, value } = lengthOf(point);
  return unit === "part" ? `calc(${1 - value} * ${size})` : `max(0px, ${size} - ${value}px)`;
}

export function largestOf(points: readonly SnapPoint[], size: number): SnapPoint | undefined {
  return points.reduce<SnapPoint | undefined>(
    (largest, point) =>
      largest === undefined || restOf(point, size) <= restOf(largest, size) ? point : largest,
    undefined,
  );
}
