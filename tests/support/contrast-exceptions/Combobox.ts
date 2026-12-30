import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

const mutedText = [
  rootOf("ComboboxEmpty"),
  componentPart("ComboboxGroup", "label", "default"),
].flatMap((part) =>
  excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
);

export const comboboxContrast: PartContrast = {
  exceptions: [
    ...mutedText.map((exception) => ({ ...exception, checkedByAxe: true as const })),
    ...[rootOf("ComboboxFooter"), rootOf("ComboboxHeader")].flatMap((part) =>
      excused("edge", "--osechi-color-separator", "--osechi-color-body", bothSchemes, part),
    ),
  ],
};
