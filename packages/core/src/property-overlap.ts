import { ownValueOf } from "#/src/own-value.ts";

const sidesNamed = {
  "": "top bottom left right start end",
  "-block": "top bottom",
  "-block-start": "top",
  "-block-end": "bottom",
  "-top": "top",
  "-bottom": "bottom",
  "-inline": "left right start end",
  "-inline-start": "start",
  "-inline-end": "end",
  "-left": "left",
  "-right": "right",
} as const;

const sidePlacedByName = /^(?:left|right)$/;
const sidePlacedByDirection = /^(?:start|end)$/;

const longhandsOf: Readonly<Record<string, RegExp>> = {
  background: /^background-(?!blend-mode)/,
  "background-position": /^background-position-[xy]$/,
  border: /^border-(?!collapse|spacing|.*radius)/,
  "border-radius": /^border-.+-radius$/,
  flex: /^flex-(?:grow|shrink|basis)$/,
  font: /^(?:font-|line-height$)/,
  "text-decoration": /^text-decoration-(?!skip)/,
};

const otherNames: Readonly<Record<string, string>> = {
  "inline-size": "width",
  "block-size": "height",
  "min-inline-size": "min-width",
  "min-block-size": "min-height",
  "max-inline-size": "max-width",
  "max-block-size": "max-height",
  top: "inset-top",
  bottom: "inset-bottom",
  left: "inset-left",
  right: "inset-right",
};

type Placed = { readonly box: string; readonly sides: readonly string[] };

function placed(property: string): Placed | undefined {
  const [, box, side] = /^(margin|padding|inset)(-.+)?$/.exec(property) ?? [];
  const sides = ownValueOf(sidesNamed, side ?? "");
  return box === undefined || sides === undefined ? undefined : { box, sides: sides.split(" ") };
}

function nameOf(property: string): string {
  return ownValueOf(otherNames, property) ?? property;
}

export function covers(property: string, other: string): boolean {
  const [name, otherName] = [nameOf(property), nameOf(other)];
  const [whole, part] = [placed(name), placed(otherName)];
  if (whole && part) {
    return whole.box === part.box && part.sides.every((side) => whole.sides.includes(side));
  }
  return name === otherName || (ownValueOf(longhandsOf, name)?.test(otherName) ?? false);
}

export function overlaps(property: string, other: string): boolean {
  if (covers(property, other) || covers(other, property)) return true;
  const [one, two] = [placed(nameOf(property)), placed(nameOf(other))];
  if (!one || !two || one.box !== two.box) return false;
  const either = (sides: RegExp, others: RegExp) =>
    one.sides.some((side) => sides.test(side)) && two.sides.some((side) => others.test(side));
  return (
    either(sidePlacedByName, sidePlacedByDirection) ||
    either(sidePlacedByDirection, sidePlacedByName)
  );
}
