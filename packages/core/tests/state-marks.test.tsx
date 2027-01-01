import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
import { elementsOf } from "#/tests/markup.ts";

test.each([
  ["Alert", { title: "Title", withCloseButton: true }, ["data-with-close-button"]],
  ["Button", { loading: true }, ["data-loading"]],
  [
    "Checkbox",
    { disabled: true, error: "Err", indeterminate: true, withErrorStyles: true },
    ["data-disabled", "data-drawn", "data-error", "data-indeterminate", "data-with-error-styles"],
  ],
  ["CheckboxIndicator", {}, ["data-drawn"]],
] as const)("%s writes each mark of its state as an empty attribute", (name, props, marks) => {
  const written = elementsOf(render(name, props)).flatMap(({ attributes }) => attributes);
  for (const mark of marks) {
    const values = written.filter(([attribute]) => attribute === mark).map(([, value]) => value);
    expect(new Set(values), mark).toEqual(new Set([true]));
  }
});
