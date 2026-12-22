type ControlAttribute = "disabled" | "required" | "size";

const elementsTaking: Readonly<Record<ControlAttribute, ReadonlySet<string>>> = {
  disabled: new Set(["button", "fieldset", "input", "select", "textarea"]),
  required: new Set(["input", "select", "textarea"]),
  size: new Set(["input", "select"]),
};

export function controlTakes(attribute: ControlAttribute, component: unknown): boolean {
  return (
    typeof component !== "string" ||
    component.includes("-") ||
    elementsTaking[attribute].has(component)
  );
}
