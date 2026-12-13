export const stableClassPrefix = "osechi-";

export function stableClass(component: string, part: string): string {
  return `${stableClassPrefix}${component}-${part}`;
}

export function stableClassesLike<Part extends string>(
  component: string,
  like: Readonly<Record<Part, string>>,
): Record<Part, string> {
  return Object.fromEntries(
    Object.keys(like).map((part) => [part, stableClass(component, part)]),
  ) as Record<Part, string>;
}
