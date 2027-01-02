import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Affix } from "#/dist/index.js";
import { rootElementOf, valuesOf } from "#/tests/markup.ts";

test.each([
  [true, [true]],
  [false, []],
])("withSafeArea={%s} marks the root for the styles that keep it off a notch", (given, marks) => {
  const html = renderToString(() => (
    <Affix withinPortal={false} withSafeArea={given}>
      Top
    </Affix>
  ));
  expect(valuesOf(rootElementOf(html), "data-with-safe-area")).toEqual(marks);
});
