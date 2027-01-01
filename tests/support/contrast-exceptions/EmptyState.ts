import {
  componentPart,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

const mutedOn = (background: string, part: string) =>
  excused("text", "--osechi-color-muted", background, ["light"], part);

export const emptyStateContrast: PartContrast = {
  exceptions: [
    ...mutedOn("--osechi-color-body", rootOf("EmptyStateDescription")),
    ...mutedOn("--osechi-color-body", rootOf("EmptyStateIndicator")),
    ...mutedOn(
      "--osechi-color-default",
      componentPart("EmptyStateIndicator", "root", "[data-with-background]"),
    ),
  ],
};
