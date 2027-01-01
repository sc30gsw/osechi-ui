import { variantAttribute } from "#/packages/core/src/color-table.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";

const betweenSelectors = /, (?![^(]*\))/;
const pseudoClassAxeCannotRead = /:(?!not\(|is\()/;

export function colorContrastRuleOf(parts: readonly PartContrast[]) {
  const labels = parts.flatMap((part) => part.labels ?? []);
  const labelsWhenFilled = parts.flatMap((part) => part.labelsWhenFilled ?? []);
  const labelsUnder = parts.flatMap((part) => part.labelsUnder ?? []);
  const inactiveText = parts.flatMap((part) => part.inactiveText ?? []);
  const textClassesIn = (selector: string) =>
    selector.includes(`[${variantAttribute}="filled"]`) ? [...labels, ...labelsWhenFilled] : labels;
  const excepted = new Set(
    parts
      .flatMap(({ exceptions = [] }) => exceptions)
      .filter(({ checkedByAxe, kind }) => kind === "text" && !checkedByAxe)
      .flatMap(({ drawnIn }) => drawnIn.split(betweenSelectors))
      .filter((selector) => !pseudoClassAxeCannotRead.test(selector)),
  );
  const exceptedText = [...excepted].flatMap((selector) => [
    selector,
    `${selector} > bdi`,
    ...textClassesIn(selector).map((label) => `${selector} .${label}`),
    ...labelsUnder.flatMap(({ condition, labels }) =>
      labels.map((label) => `${selector}${condition} .${label}`),
    ),
  ]);
  return {
    id: "color-contrast",
    selector: `*${[...exceptedText, ...inactiveText].map((part) => `:not(${part})`).join("")}`,
  };
}
