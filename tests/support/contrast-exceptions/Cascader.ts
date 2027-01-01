import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const mutedText = [
  componentPart("Cascader", "columnEmpty", "default"),
  componentPart("Cascader", "columnOptionIcon", "default"),
  componentPart("Cascader", "columnsOverflow", "[data-position]"),
].flatMap((part) =>
  excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
);

export const cascaderContrast: PartContrast = {
  exceptions: [
    ...mutedText.map((exception) => ({ ...exception, checkedByAxe: true as const })),
    ...[
      componentPart("Cascader", "column", "default"),
      componentPart("Cascader", "columnsOverflow", '[data-position="start"]'),
    ].flatMap((part) =>
      excused("edge", "--osechi-color-separator", "--osechi-color-body", bothSchemes, part),
    ),
  ],
};
