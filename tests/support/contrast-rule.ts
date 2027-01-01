import { variantAttribute } from "#/packages/core/src/color-table.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";

const betweenSelectors = /, (?![^(]*\))/;
const pseudoClassAxeCannotRead = /:(?!not\(|is\()/;
const innermostBrackets = /\([^()]*\)|\[[^\]]*\]/g;

function classOfWhatItSelects(selector: string): string | undefined {
  const outside = selector.replace(innermostBrackets, "");
  return outside === selector
    ? /\.[\w-]+(?=[^ >]*$)/.exec(selector)?.[0]
    : classOfWhatItSelects(outside);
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

export function colorContrastRuleOf(parts: readonly PartContrast[]) {
  const inactiveText = parts.flatMap((part) => part.inactiveText ?? []);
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
  const labelsIn = (
    selectors: readonly string[],
    condition: string,
    labels: readonly string[],
  ): string[] =>
    selectors.length === 0 || labels.length === 0
      ? []
      : [`${byItsClass(selectors)}${condition} ${anyOf(labels.map((label) => `.${label}`))}`];
  const exceptedText = [
    byItsClass([...excepted, ...inactiveText]),
    ...labelsIn(
      excepted,
      "",
      parts.flatMap((part) => part.labels ?? []),
    ),
    ...labelsIn(
      filled,
      "",
      parts.flatMap((part) => part.labelsWhenFilled ?? []),
    ),
    ...parts.flatMap(({ labelsUnder }) =>
      labelsUnder === undefined
        ? []
        : labelsIn(excepted, labelsUnder.condition, labelsUnder.labels),
    ),
  ];
  return { id: "color-contrast", selector: `*:not(${exceptedText.join(", ")})` };
}
