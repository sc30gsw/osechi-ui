const widestWrapped = "min(20rem, calc(100vw - 1rem))";

export function wrappedWidth(given: {
  readonly multiline: boolean;
  readonly w?: unknown;
  readonly maw?: unknown;
}): { readonly "max-width"?: string } {
  const isFree = given.w === undefined && given.maw === undefined;
  return given.multiline && isFree ? { "max-width": widestWrapped } : {};
}

export type PlacedByTheTooltip = {
  m?: never;
  mx?: never;
  my?: never;
  mt?: never;
  mb?: never;
  ml?: never;
  mr?: never;
  ms?: never;
  me?: never;
  mis?: never;
  mie?: never;
  pos?: never;
  inset?: never;
  top?: never;
  left?: never;
  bottom?: never;
  right?: never;
};
