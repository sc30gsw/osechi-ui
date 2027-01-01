export type CoveredPress = { readonly covered: boolean; readonly held: boolean };
export type CoveredPressEvent = "cover" | "uncover" | "down" | "down elsewhere" | "release";

export const noCoveredPress = { covered: false, held: false } as const satisfies CoveredPress;

export function coveredPressAfter(press: CoveredPress, event: CoveredPressEvent): CoveredPress {
  if (event === "cover") return { covered: true, held: press.held };
  if (event === "uncover") return { covered: false, held: press.held };
  return { covered: press.covered, held: event === "down" };
}

export function hearsPresses(press: CoveredPress): boolean {
  return press.covered || press.held;
}
