import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createEditable } from "#/dist/index.js";

test("the server renders createEditable at its values", () => {
  expect(
    renderToString(() => {
      const editable = createEditable({ defaultEditing: true, defaultValue: "Tea" });
      return `${editable.value()} ${editable.editing()} ${editable.submitMode()}`;
    }),
  ).toBe("Tea true both");
});
