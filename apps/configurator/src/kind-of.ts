import type { ControlKind, Literal, PropSpec } from "#/src/spec.ts";

/** A closed union is drawn as radios while it has at most this many options... */
const segmentedOptions = 5;
/** ...whose labels together are at most this long, so they fit the controls column. */
const segmentedLength = 24;

function fitsSegments(options: readonly Literal[]): boolean {
  return (
    options.length <= segmentedOptions && options.map(String).join("").length <= segmentedLength
  );
}

/** Whether a prop may be left unset: optional, with no default that would show instead. */
export function canBeUnset(spec: PropSpec): boolean {
  return !spec.required && spec.defaultValue === undefined;
}

/** The control a prop gets, from its generated spec alone. */
export function kindOf(spec: PropSpec): ControlKind {
  const { control } = spec;
  if (control === false) return { kind: "fixed" };
  switch (control.type) {
    case "boolean":
      return { kind: "switch" };
    case "select": {
      const options = spec.options ?? [];
      return fitsSegments(options)
        ? { kind: "segmented", options }
        : { kind: "select", options, unset: canBeUnset(spec) };
    }
    case "object":
      return { kind: "json" };
    case "number":
      return { kind: "number" };
    case "text": {
      if (spec.color !== undefined) {
        return { kind: "color", palettes: spec.color.palettes, shades: spec.color.shades };
      }
      const steps = spec.literals.filter((literal) => typeof literal === "string");
      return spec.scale !== undefined && steps.length > 0
        ? { kind: "scale", steps, free: spec.open }
        : { kind: "text" };
    }
  }
}

const kindRank: Readonly<Record<ControlKind["kind"], number>> = {
  color: 0,
  segmented: 1,
  select: 1,
  scale: 2,
  switch: 3,
  text: 4,
  number: 4,
  json: 5,
  fixed: 6,
};

/**
 * The component's own props in the order the controls column shows them: the look first
 * (colour, then the closed unions, then the scales), then the switches, then the free values,
 * each in declaration order.
 */
export function inShowingOrder(specs: readonly PropSpec[]): PropSpec[] {
  return specs
    .map((spec, at) => ({ spec, at, rank: kindRank[kindOf(spec).kind] }))
    .sort((one, other) => one.rank - other.rank || one.at - other.at)
    .map(({ spec }) => spec);
}
