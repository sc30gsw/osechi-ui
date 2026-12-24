import type { CompiledPart } from "#/src/part-sources.ts";

const looks = new WeakMap<object, CompiledPart>();

export function carryingLook<Classes extends object>(
  classes: Classes,
  look: CompiledPart,
): Classes {
  looks.set(classes, look);
  return classes;
}

function propertiesOfLooksIn(classes: unknown): readonly string[] {
  if (!Array.isArray(classes)) return [];
  return [...Object.keys(looks.get(classes) ?? {}), ...classes.flatMap(propertiesOfLooksIn)];
}

export function underOuterLooks(look: CompiledPart, given: unknown): CompiledPart {
  const outer = new Set(propertiesOfLooksIn(given));
  return outer.size === 0
    ? look
    : Object.fromEntries(Object.entries(look).filter(([property]) => !outer.has(property)));
}
