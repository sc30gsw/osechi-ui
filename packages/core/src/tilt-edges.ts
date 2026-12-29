export function edgeRatio(fromCentre: number): number {
  return Math.min(1, Math.max(-1, fromCentre * 2)) || 0;
}
