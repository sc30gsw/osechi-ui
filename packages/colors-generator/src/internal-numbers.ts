export function within(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}
