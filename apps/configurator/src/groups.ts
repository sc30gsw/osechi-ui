import { inShowingOrder } from "#/src/kind-of.ts";
import type { PropSpec } from "#/src/spec.ts";

/** What each group of shared props is called where the configurator lists it. */
const sharedGroupLabels: Readonly<Record<string, string>> = {
  stylePropTable: "Style props",
  visibilityTable: "Visibility",
  StylesApiProps: "Styles API",
  Styling: "Element",
  PolymorphicProps: "Element",
};

export type PropGroup = { readonly label: string; readonly props: readonly PropSpec[] };

/** The props the controls column shows open: the component's own, or the ones a page names first. */
export function firstProps(specs: readonly PropSpec[], first?: readonly string[]): PropSpec[] {
  if (first === undefined) return inShowingOrder(specs.filter(({ shared }) => !shared));
  return first.flatMap((name) => specs.filter((spec) => spec.name === name));
}

/** Every other prop, under a group named for what declares it, in declaration order. */
export function groupsOf(specs: readonly PropSpec[], first?: readonly string[]): PropGroup[] {
  const shown = new Set(firstProps(specs, first).map(({ name }) => name));
  const groups = new Map<string, PropSpec[]>();
  for (const spec of specs) {
    if (shown.has(spec.name)) continue;
    const label = sharedGroupLabels[spec.group] ?? spec.group;
    groups.set(label, [...(groups.get(label) ?? []), spec]);
  }
  return [...groups].map(([label, props]) => ({ label, props }));
}
