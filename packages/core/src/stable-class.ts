export const stableClassPrefix = "osechi-";

export function stableClass(component: string, part: string): string {
  return `${stableClassPrefix}${component}-${part}`;
}

export function stableClassesLike<Part extends string>(
  component: string,
  like: Readonly<Record<Part, string>>,
): Record<Part, string> {
  const parts: readonly Part[] = Object.keys(like).filter((part): part is Part =>
    Object.hasOwn(like, part),
  );
  return Object.fromEntries(parts.map((part) => [part, stableClass(component, part)])) as Record<
    Part,
    string
  >;
}
