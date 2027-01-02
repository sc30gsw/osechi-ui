import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Button } from "#/dist/index.js";
import { classesOf, elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

test("Button preserves consumer aria-disabled, aria-busy and attributes.root.disabled when not loading", () => {
  const html = renderToString(() => (
    <Button data-disabled="" aria-disabled="true" aria-busy="true">
      Save
    </Button>
  ));
  const root = rootElementOf(html);
  expect(valuesOf(root, "aria-disabled")).toEqual(["true"]);
  expect(valuesOf(root, "aria-busy")).toEqual(["true"]);
  expect(valuesOf(root, "data-disabled")).toEqual([true]);

  const withRootDisabled = renderToString(() => (
    <Button attributes={{ root: { disabled: true } }}>Save</Button>
  ));
  expect(valuesOf(rootElementOf(withRootDisabled), "disabled")).toEqual([true]);
});

test("Button loading Loader does not emit role=status inside aria-hidden loader wrapper", () => {
  const html = renderToString(() => <Button loading>Saving</Button>);
  expect(html).not.toContain('role="status"');
});

test("unstyled={false} keeps the library's classes on the Loader of a Button", () => {
  const classesIn = (view: () => JSX.Element) => elementsOf(renderToString(view)).map(classesOf);
  expect(
    classesIn(() => (
      <Button loading unstyled={false}>
        Save
      </Button>
    )),
  ).toEqual(classesIn(() => <Button loading>Save</Button>));
});

test("Button writes data-disabled with the number or the text it is given", () => {
  for (const given of [0, 2, "soon"]) {
    const root = rootElementOf(renderToString(() => <Button data-disabled={given}>Save</Button>));
    expect(valuesOf(root, "data-disabled")).toEqual([String(given)]);
  }
});
