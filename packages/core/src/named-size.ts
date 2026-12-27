const namedSizes: ReadonlySet<unknown> = new Set(["xs", "sm", "md", "lg", "xl"]);

export function isNamedSize(size: unknown): boolean {
  return namedSizes.has(size);
}
