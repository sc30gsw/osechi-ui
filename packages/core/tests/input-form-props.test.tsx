import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Input } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";
import type { InputProps as FieldProps } from "../../form/src/types";

function control(field: Pick<FieldProps<string>, "error">) {
  const props = { value: "", ...field } as FieldProps<string>;
  const html = renderToString(() => <Input {...props} />);
  const [input] = elementsOf(html).filter(({ tag }) => tag === "input");
  return { html, invalid: input && valuesOf(input, "aria-invalid") };
}

test("an Input takes the props a form gives a field, and marks itself invalid for its error without showing it", () => {
  const { html, invalid } = control({ error: "Enter a name" });

  expect(invalid).toEqual(["true"]);
  expect(html).not.toContain("Enter a name");
  expect(control({ error: undefined }).invalid).toEqual([]);
});
