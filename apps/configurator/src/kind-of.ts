import type { ControlKind, Literal, PropSpec } from "#/src/spec.ts";

const segmentedOptions = 5;
const segmentedLength = 24;

function fitsSegments(options: readonly Literal[]): boolean {
  return (
    options.length <= segmentedOptions && options.map(String).join("").length <= segmentedLength
  );
}

export function canBeUnset(spec: PropSpec): boolean {
  return !spec.required && spec.defaultValue === undefined;
}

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
      return { kind: "json", entries: spec.entries };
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

export function inShowingOrder(specs: readonly PropSpec[]): PropSpec[] {
  return specs
    .map((spec, at) => ({ spec, at, rank: kindRank[kindOf(spec).kind] }))
    .sort((one, other) => one.rank - other.rank || one.at - other.at)
    .map(({ spec }) => spec);
}
