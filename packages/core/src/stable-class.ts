export const stableClassPrefix = "osechi-";

export function stableClass(component: string, part: string): string {
  return `${stableClassPrefix}${component}-${part}`;
}
