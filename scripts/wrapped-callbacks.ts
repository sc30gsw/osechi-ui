const wrappedCallback = /\{(?=stryMutAct_\w+\("\d+"\) \? \(\) => undefined : )/g;

export function withConstantCallbacks(instrumented: string): string {
  return instrumented.replace(wrappedCallback, "{/*@static*/ ");
}
