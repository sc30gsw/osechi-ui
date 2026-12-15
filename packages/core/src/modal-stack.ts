export type StackChange =
  | { readonly opens: string }
  | { readonly closes: string }
  | { readonly closesAll: true };

export function stackAfter(stack: readonly string[], change: StackChange): readonly string[] {
  if ("closesAll" in change) return stack.length === 0 ? stack : [];
  if ("closes" in change) {
    return stack.includes(change.closes) ? stack.filter((each) => each !== change.closes) : stack;
  }
  return stack.includes(change.opens) ? stack : [...stack, change.opens];
}

export function topOf(stack: readonly string[]): string | undefined {
  return stack[stack.length - 1];
}

export function isCovered(stack: readonly string[], id: string): boolean {
  return stack.includes(id) && topOf(stack) !== id;
}
