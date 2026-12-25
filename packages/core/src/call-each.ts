export function callEach(calls: readonly ((() => void) | undefined)[]): void {
  let thrown: { readonly error: unknown } | undefined;
  for (const call of calls) {
    try {
      call?.();
    } catch (error) {
      thrown ??= { error };
    }
  }
  if (thrown) throw thrown.error;
}
