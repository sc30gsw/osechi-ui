import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { IconButton, OsechiProvider } from "#/dist/index.js";
import { classesOf, elementsOf, valuesOf } from "#/tests/markup.ts";

test("a theme's activeClassName is on an IconButton, and on no disabled or loading one", () => {
  const html = renderToString(() => (
    <OsechiProvider theme={{ activeClassName: "own-active" }}>
      <IconButton aria-label="Ready" />
      <IconButton aria-label="Off" disabled />
      <IconButton aria-label="Busy" loading />
    </OsechiProvider>
  ));
  const pressable = elementsOf(html).filter((element) => classesOf(element).includes("own-active"));
  expect(pressable.flatMap((element) => valuesOf(element, "aria-label"))).toEqual(["Ready"]);
});
