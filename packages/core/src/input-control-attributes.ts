import { FieldBox } from "#/src/field-box.tsx";

export type ControlAttribute = "disabled" | "required" | "size";

const elementsTaking: Readonly<Record<ControlAttribute, ReadonlySet<string>>> = {
  disabled: new Set(["button", "fieldset", "input", "select", "textarea"]),
  required: new Set(["input", "select", "textarea"]),
  size: new Set(["input", "select"]),
};

const labelable: ReadonlySet<string> = new Set([
  "button",
  "input",
  "meter",
  "output",
  "progress",
  "select",
  "textarea",
]);

const isOneOf = (elements: ReadonlySet<string>, component: unknown): boolean =>
  component !== FieldBox &&
  (typeof component !== "string" || component.includes("-") || elements.has(component));

export function controlTakes(attribute: ControlAttribute, component: unknown): boolean {
  return isOneOf(elementsTaking[attribute], component);
}

export function isLabelable(component: unknown): boolean {
  return isOneOf(labelable, component);
}
