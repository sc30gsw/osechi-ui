export function inRem(length: number): string {
  return `calc(${length}rem * var(--osechi-scale))`;
}
