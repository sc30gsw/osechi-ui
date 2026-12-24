const namedSizes: ReadonlySet<unknown> = new Set(["xs", "sm", "md", "lg", "xl"]);

export const lengthUnlessNamed = <Size>(size: Size) => (namedSizes.has(size) ? undefined : size);
