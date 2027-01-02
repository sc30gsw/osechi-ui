import { variantAttribute } from "#/packages/core/src/color-table.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";

const betweenSelectors = /, (?![^(]*\))/;
const pseudoClassAxeCannotRead = /:(?!not\(|is\()/;
const innermostBrackets = /\([^()]*\)|\[[^[\]]*\]/g;
const compoundsWithoutBrackets = /^[\w.:*> -]+$/;

function classOfWhatItSelects(selector: string): string | undefined {
  const outside = selector.replace(innermostBrackets, "");
  if (outside !== selector) return classOfWhatItSelects(outside);
  return compoundsWithoutBrackets.test(selector)
    ? /\.[\w-]+(?=[^ >]*$)/.exec(selector)?.[0]
    : undefined;
}

const anyOf = (selectors: readonly string[]) => `:is(${selectors.join(", ")})`;

function byItsClass(selectors: readonly string[]): string {
  const classed = Map.groupBy(selectors, classOfWhatItSelects);
  return anyOf(
    [...classed].flatMap(([className, own]) =>
      className === undefined ? own : [`${className}${anyOf(own)}`],
    ),
  );
}

function labelsIn(
  selectors: readonly string[],
  condition: string,
  labels: readonly string[],
): string[] {
  if (selectors.length === 0) return [];
  const below = Map.groupBy(labels, (label) => /[ >].*$/.exec(label)?.[0] ?? "");
  return [...below].map(([inside, own]) => {
    const parts = own.map((label) => `.${label.slice(0, label.length - inside.length)}`);
    return `${byItsClass(selectors)}${condition} ${anyOf(parts)}${inside}`;
  });
}

export function colorContrastRuleOf(parts: readonly PartContrast[]) {
  const excepted = [
    ...new Set(
      parts
        .flatMap(({ exceptions = [] }) => exceptions)
        .filter(({ checkedByAxe, kind }) => kind === "text" && !checkedByAxe)
        .flatMap(({ drawnIn }) => drawnIn.split(betweenSelectors))
        .filter((selector) => !pseudoClassAxeCannotRead.test(selector)),
    ),
  ];
  const filled = excepted.filter((selector) => selector.includes(`[${variantAttribute}="filled"]`));
  const drawn = [...excepted, ...parts.flatMap(({ inactiveText = [] }) => inactiveText)];
  const leftOut = [
    ...(drawn.length === 0 ? [] : [byItsClass(drawn)]),
    ...(excepted.length === 0 ? [] : [`${byItsClass(excepted)} > bdi`]),
    ...labelsIn(
      excepted,
      "",
      parts.flatMap(({ labels = [] }) => labels),
    ),
    ...labelsIn(
      filled,
      "",
      parts.flatMap(({ labelsWhenFilled = [] }) => labelsWhenFilled),
    ),
    ...parts.flatMap(({ labelsUnder }) =>
      labelsUnder === undefined
        ? []
        : labelsIn(excepted, labelsUnder.condition, labelsUnder.labels),
    ),
  ];
  return {
    id: "color-contrast",
    selector: leftOut.length === 0 ? "*" : `*:not(${leftOut.join(", ")})`,
  };
}
