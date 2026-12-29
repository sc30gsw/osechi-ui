import { expect, test } from "vite-plus/test";
import { controlTakes, isLabelable } from "#/src/input-control-attributes.ts";

const elements = [
  "a",
  "button",
  "div",
  "fieldset",
  "font",
  "hr",
  "input",
  "label",
  "legend",
  "meter",
  "object",
  "optgroup",
  "option",
  "output",
  "progress",
  "select",
  "span",
  "textarea",
];

const isAControl = (element: Element) => "willValidate" in element;

test.for(elements)("what a <%s> takes is what the browser gives it", (name) => {
  const element = document.createElement(name);
  for (const attribute of ["disabled", "required", "size"] as const) {
    expect([attribute, controlTakes(attribute, name)]).toEqual([
      attribute,
      isAControl(element) && attribute in element,
    ]);
  }
  expect(isLabelable(name)).toBe("labels" in element);
});

test("a custom element and a component take each attribute and a label", () => {
  for (const component of ["my-field", () => undefined]) {
    expect(controlTakes("disabled", component)).toBe(true);
    expect(isLabelable(component)).toBe(true);
  }
});
