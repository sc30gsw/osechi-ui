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

test("unstyled takes the library's classes off the Loader of an IconButton, and unstyled={false} keeps them", () => {
  const loaderOf = (unstyled: boolean) =>
    renderToString(() => <IconButton aria-label="Busy" loading unstyled={unstyled} />);
  const plain = renderToString(() => <IconButton aria-label="Busy" loading />);
  const classesIn = (html: string) => elementsOf(html).map(classesOf);
  expect(classesIn(loaderOf(false))).toEqual(classesIn(plain));
  expect(classesIn(loaderOf(true))).not.toEqual(classesIn(plain));
});
