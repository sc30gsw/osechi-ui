import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { CloseButton, OsechiProvider } from "#/dist/index.js";
import { elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

test("CloseButton keeps default type=button when given explicit type={undefined}", () => {
  const html = renderToString(() => <CloseButton aria-label="Close" type={undefined} />);
  expect(valuesOf(rootElementOf(html), "type")).toEqual(["button"]);
});

test("CloseButton renders custom icon without default SVG and sets disabled attributes", () => {
  const html = renderToString(() => <CloseButton aria-label="Close" icon="×" disabled />);
  expect(html).not.toContain("<svg");
  expect(html).toContain("×");
  const root = rootElementOf(html);
  expect(valuesOf(root, "disabled")).toEqual([true]);
  expect(valuesOf(root, "data-disabled")).toEqual([true]);
});

test('CloseButton with component="a" and disabled sets aria-disabled without native disabled', () => {
  const html = renderToString(() => (
    <CloseButton component="a" href="#close" aria-label="Close" disabled />
  ));
  const root = rootElementOf(html);
  expect(valuesOf(root, "disabled")).toEqual([]);
  expect(valuesOf(root, "aria-disabled")).toEqual(["true"]);
  expect(valuesOf(root, "data-disabled")).toEqual([true]);
});

test("a theme's activeClassName is on a CloseButton, and on no disabled one", () => {
  const html = renderToString(() => (
    <OsechiProvider theme={{ activeClassName: "own-active" }}>
      <CloseButton aria-label="Close" />
      <CloseButton aria-label="Off" disabled />
    </OsechiProvider>
  ));
  const pressable = elementsOf(html).filter((element) =>
    valuesOf(element, "class").some((given) => String(given).split(" ").includes("own-active")),
  );
  expect(pressable.flatMap((element) => valuesOf(element, "aria-label"))).toEqual(["Close"]);
});
