import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

test("the server writes no key of a Modal part's attributes that is not an attribute name, as the browser does not", () => {
  const html = render("Modal", {
    opened: true,
    attributes: { close: { "": 0, "a b": 1, "a=b": 2, "data-kept": "y" } },
  });
  const close = elementsOf(html).find((element) => element.tag === "button");

  expect(close?.attributes.map(([name]) => name).sort()).toEqual([
    "_hk",
    "aria-label",
    "class",
    "data-kept",
    "data-size",
    "data-slot",
    "data-variant",
    "type",
  ]);
});

test("the Close button takes closeButtonProps as the props of a CloseButton, over the attributes of its part, and writes no key that is not an attribute name", () => {
  const html = render("Modal", {
    opened: true,
    closeButtonProps: {
      "": 0,
      "a b": 1,
      "aria-label": "Dismiss",
      "data-kept": "own",
      "data-own": "y",
      size: "lg",
      variant: "transparent",
    } as never,
    attributes: { close: { "data-kept": "part", "data-part": "z" } },
  });
  const close = elementsOf(html).find((element) => element.tag === "button");
  const written = Object.fromEntries(close?.attributes ?? []);

  expect(written).toMatchObject({
    "aria-label": "Dismiss",
    "data-kept": "own",
    "data-own": "y",
    "data-part": "z",
    "data-size": "lg",
    "data-variant": "transparent",
  });
  expect(Object.keys(written)).not.toContain("");
  expect(Object.keys(written)).not.toContain("a b");
});

test("the server names a Modal built from its parts by its Modal.Title, and leaves one without a title unnamed", () => {
  const { Modal } = library;
  const dialogOf = (titled: boolean) => {
    const html = renderToString(() => (
      <Modal.Root opened>
        <Modal.Content>
          <Modal.Header>{titled ? <Modal.Title>Profile</Modal.Title> : null}</Modal.Header>
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ));
    const dialog = elementsOf(html).find((element) => valuesOf(element, "role")[0] === "dialog");
    if (dialog === undefined) throw new Error(`no dialog in ${html}`);
    const heading = elementsOf(html).find((element) => element.tag === "h2");
    return { dialog, heading };
  };
  const titled = dialogOf(true);
  const untitled = dialogOf(false);

  expect(valuesOf(titled.dialog, "aria-labelledby")).toHaveLength(1);
  expect(valuesOf(titled.dialog, "aria-labelledby")).toEqual(
    titled.heading === undefined ? [] : valuesOf(titled.heading, "id"),
  );
  expect(untitled.heading).toBeUndefined();
  expect(valuesOf(untitled.dialog, "aria-labelledby")).toEqual([]);
});
