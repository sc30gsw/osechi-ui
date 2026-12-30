import type { JSX } from "@solidjs/web";

export type SectionLoader = (place: { readonly beside: boolean }) => JSX.Element | undefined;

type Arrange = (loader: SectionLoader) => JSX.Element;

const arrangements = new WeakSet<object>();

/**
 * Lets a right section place the loader of its `Input` itself, so that what else it holds stays while the field loads.
 * @param arrange Called once, with a function that gives the loader, or `undefined` while none is shown at the right.
 * @returns The `rightSection` to give to `InputBase`.
 * @public
 */
export function placingTheLoader(arrange: Arrange): JSX.Element {
  arrangements.add(arrange);
  return arrange as unknown as JSX.Element;
}

export function arrangementOf(section: unknown): Arrange | undefined {
  return typeof section === "function" && arrangements.has(section)
    ? (section as Arrange)
    : undefined;
}
