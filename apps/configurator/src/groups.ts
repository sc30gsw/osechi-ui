import { inShowingOrder } from "#/src/kind-of.ts";
import type { PropSpec } from "#/src/spec.ts";

const sharedGroupLabels: Readonly<Record<string, string>> = {
  stylePropTable: "Style props",
  visibilityTable: "Visibility",
  StylesApiProps: "Styles API",
  Styling: "Element",
  PolymorphicProps: "Element",
};

const groupOrder = ["Styles API", "Style props", "Visibility", "Element"];

type PropGroup = { readonly label: string; readonly props: readonly PropSpec[] };

function labelOf(spec: PropSpec): string {
  return sharedGroupLabels[spec.group] ?? spec.group;
}

function rankOf(label: string): number {
  const at = groupOrder.indexOf(label);
  return at < 0 ? groupOrder.length : at;
}

export function firstProps(specs: readonly PropSpec[], first?: readonly string[]): PropSpec[] {
  if (first === undefined) {
    return inShowingOrder(specs.filter((spec) => !spec.shared));
  }
  return first.flatMap((name) => specs.filter((spec) => spec.name === name));
}

export function groupsOf(specs: readonly PropSpec[], first?: readonly string[]): PropGroup[] {
  const shown = new Set(firstProps(specs, first).map(({ name }) => name));
  const groups = new Map<string, PropSpec[]>();
  for (const spec of specs) {
    if (shown.has(spec.name)) continue;
    const label = labelOf(spec);
    groups.set(label, [...(groups.get(label) ?? []), spec]);
  }
  return [...groups]
    .map(([label, props]) => ({ label, props }))
    .sort((one, other) => rankOf(one.label) - rankOf(other.label));
}
