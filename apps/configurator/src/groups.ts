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

/** The props of the Styles API, which a component may declare itself, as `Grid` does `classes`. */
const stylesApiProps = new Set(["classes", "styles", "unstyled"]);
const stylesApi = "Styles API";
/** The order the groups take on every component. */
const groupOrder = ["Styles API", "Style props", "Visibility", "Element"];

export type PropGroup = { readonly label: string; readonly props: readonly PropSpec[] };

function labelOf(spec: PropSpec): string {
  if (stylesApiProps.has(spec.name)) return stylesApi;
  return sharedGroupLabels[spec.group] ?? spec.group;
}

function rankOf(label: string): number {
  const at = groupOrder.indexOf(label);
  return at < 0 ? groupOrder.length : at;
}

/** The props the controls column shows open: the component's own, or the ones a page names first. */
export function firstProps(specs: readonly PropSpec[], first?: readonly string[]): PropSpec[] {
  if (first === undefined) {
    return inShowingOrder(specs.filter((spec) => !spec.shared && !stylesApiProps.has(spec.name)));
  }
  return first.flatMap((name) => specs.filter((spec) => spec.name === name));
}

/** Every other prop, under a group named for what declares it, the groups in one order everywhere. */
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
