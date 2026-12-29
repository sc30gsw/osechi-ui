import {
  componentPart,
  excused,
  type PartContrast,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

export const editableContrast: PartContrast = {
  exceptions: [
    componentPart("EditableInput", rootPart, "::placeholder"),
    componentPart("EditablePreview", rootPart, "[data-empty]"),
    componentPart("EditableTextarea", rootPart, "::placeholder"),
  ].flatMap((part) =>
    excused("text", "--osechi-color-muted", "--osechi-color-body", ["light"], part),
  ),
};
