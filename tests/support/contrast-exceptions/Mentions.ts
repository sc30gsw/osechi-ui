import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const mentionsContrast: PartContrast = {
  exceptions: [
    componentPart("Mentions", "field", "::placeholder"),
    componentPart("Mentions", "inlineSuggestionText", "default"),
  ].flatMap((part) =>
    excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
  ),
};
