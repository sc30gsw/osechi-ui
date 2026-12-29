const wrappedCallback = /\{(?=stryMutAct_\w+\("\d+"\) \? \(\) => undefined : )/g;

/**
 * StrykerJS puts each callback of JSX in a condition, which Solid then compiles as a value that can
 * change. The mark has it compile the callback as the constant it is in the source.
 */
export function withConstantCallbacks(instrumented: string): string {
  return instrumented.replace(wrappedCallback, "{/*@static*/ ");
}
