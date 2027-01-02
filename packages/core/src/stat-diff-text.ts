export type StatDirection = "up" | "down" | "none";

export type StatDiffLabels = {
  /** Read after a change above zero, `increase` unless given. */
  readonly increase?: string;
  /** Read after a change below zero, `decrease` unless given. */
  readonly decrease?: string;
  /** Read after a change of zero, `no change` unless given. */
  readonly neutral?: string;
};

const defaultLabels = { increase: "increase", decrease: "decrease", neutral: "no change" };

const labelOf = { up: "increase", down: "decrease", none: "neutral" } as const;

export function roundedDiff(diff: number): number {
  return (Math.sign(diff) * Math.round(Math.abs(diff) * 10)) / 10 || 0;
}

export function percentText(rounded: number): string {
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

export function directionOf(diff: number): StatDirection {
  if (diff > 0) return "up";
  return diff < 0 ? "down" : "none";
}

export function sentimentOf(direction: StatDirection, good: StatDirection) {
  if (direction === "none" || good === "none") return "neutral";
  return direction === good ? "positive" : "negative";
}

export function directionLabel(direction: StatDirection, labels: StatDiffLabels = {}): string {
  const name = labelOf[direction];
  return labels[name] ?? defaultLabels[name];
}
