import type { PrimitiveServerEnv } from "#/spec/format.ts";

export function readOnTheServer(
  { render, browserResourcesReadDuring }: PrimitiveServerEnv,
  read: (seen: (...values: unknown[]) => void) => void,
): { readonly touched: readonly string[]; readonly seen: readonly unknown[] } {
  const seen: unknown[] = [];
  const touched = browserResourcesReadDuring(() => {
    render(() => {
      read((...values) => {
        seen.push(...values);
      });
      return "";
    });
  });
  return { touched, seen };
}
