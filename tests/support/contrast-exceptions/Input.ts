import {
  componentPart,
  excused,
  rootOf,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const inputContrast: PartContrast = {
  exceptions: [
    ...[
      componentPart("Input", "input::placeholder", "default"),
      rootOf("InputDescription"),
      rootOf("InputPlaceholder"),
    ].flatMap((part) =>
      excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
    ),
    ...excused(
      "text",
      "--osechi-color-error",
      "--osechi-color-body",
      ["light"],
      componentPart("InputLabel", "required", "default"),
    ),
  ],
};
