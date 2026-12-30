import { renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { consumerToken, inAnyCase } from "#/tests/arbitraries.ts";
import { library } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { elementsOf, valuesInAnyCase, valuesOf } from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

test("the server writes no key of a Modal part's attributes that is not an attribute name or whose value is an object, a null-prototype object or a list, as the browser does not", () => {
  const html = render("Modal", {
    opened: true,
    attributes: {
      close: {
        "": 0,
        "a b": 1,
        "a=b": 2,
        "data-kept": "y",
        "data-object": { nested: true } as never,
        "data-bare": Object.create(null) as never,
        "data-listed": ["a"] as never,
      },
    },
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
      variant: "subtle",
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
    "data-variant": "subtle",
  });
  expect(Object.keys(written)).not.toContain("");
  expect(Object.keys(written)).not.toContain("a b");
});

test("the server names a Modal built from its parts by its Modal.Title, and leaves one without a title unnamed", () => {
  const { Modal } = library;
  const dialogOf = (titled: boolean) => {
    const html = renderToString(() => (
      <Modal.Root withinPortal={false} opened>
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

test("the server, which knows no width, writes a Modal with fullScreenBelow as not full screen, with its header and footer in place", () => {
  const { Modal } = library;
  const html = renderToString(() => (
    <Modal.Root withinPortal={false} opened fullScreenBelow="sm">
      <Modal.Content>
        <Modal.Header>Header</Modal.Header>
        <Modal.Footer>Footer</Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  ));
  const elements = elementsOf(html);
  const written = (name: string) =>
    elements.filter((element) => valuesOf(element, name).length > 0).map(({ tag }) => tag);

  expect(written("data-full-screen")).toEqual([]);
  expect(written("data-sticky")).toEqual(["header", "footer"]);
});

const labelledByWays = [
  "Modal.Content",
  "theme",
  "Modal.Content attributes",
  "Modal.Root attributes",
  "Modal attributes",
] as const;

type LabelledByWay = (typeof labelledByWays)[number];

type LabelledBy = { way: LabelledByWay; key: string; label: string };

function dialogLabelOf(givens: readonly LabelledBy[], titled: boolean) {
  const { Modal, OsechiProvider } = library;
  const on = (way: LabelledByWay) =>
    Object.fromEntries(
      givens.filter((given) => given.way === way).map((given) => [given.key, given.label]),
    );
  const themed = "ModalContent";
  const theme = { components: { [themed]: { defaultProps: on("theme") } } };
  const html = renderToString(() => (
    <OsechiProvider theme={theme}>
      {givens.some((given) => given.way === "Modal attributes") ? (
        <Modal
          withinPortal={false}
          opened
          label="Profile"
          withCloseButton={false}
          attributes={{ content: on("Modal attributes") }}
        >
          Body
        </Modal>
      ) : (
        <Modal.Root
          withinPortal={false}
          opened
          attributes={{ content: on("Modal.Root attributes") }}
        >
          <Modal.Content
            {...on("Modal.Content")}
            attributes={{ root: on("Modal.Content attributes") }}
          >
            {titled ? <Modal.Title>Profile</Modal.Title> : null}
            <Modal.Body>Body</Modal.Body>
          </Modal.Content>
        </Modal.Root>
      )}
    </OsechiProvider>
  ));
  const dialog = elementsOf(html).find((element) => valuesOf(element, "role")[0] === "dialog");
  if (dialog === undefined) throw new Error(`no dialog in ${html}`);
  const heading = elementsOf(html).find((element) => element.tag === "h2");
  return {
    labelledBy: valuesInAnyCase(dialog, "aria-labelledby"),
    headingId: heading === undefined ? [] : valuesOf(heading, "id"),
  };
}

test("the server names a Modal's dialog by the aria-labelledby a consumer gives its content, in any case, by prop, by attributes on Modal.Root or Modal, or by the theme, over its Modal.Title, and by the title when none is given", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.option(
        fc.record({
          way: fc.constantFrom(...labelledByWays),
          key: inAnyCase("aria-labelledby"),
          label: consumerToken,
        }),
        { nil: undefined },
      ),
      fc.boolean(),
      (given, titled) => {
        const shown = given?.way === "Modal attributes" || titled;
        const { labelledBy, headingId } = dialogLabelOf(given === undefined ? [] : [given], titled);

        expect(labelledBy).toEqual(given === undefined ? (shown ? headingId : []) : [given.label]);
      },
    ),
  );
});

test.each(
  labelledByWays.flatMap((way) =>
    [null, { nested: true }, ["h"]].flatMap((label) =>
      [true, false].map((titled) => ({ way, label, titled })),
    ),
  ),
)(
  "the server writes nothing of an aria-labelledby that is $label given by $way, and names the dialog as with none given, titled: $titled",
  ({ way, label, titled }) => {
    const shown = way === "Modal attributes" || titled;
    const { labelledBy, headingId } = dialogLabelOf(
      [{ way, key: "aria-labelledby", label: label as never }],
      titled,
    );

    expect(labelledBy).toEqual(shown ? headingId : []);
  },
);

const unwritten: unknown[] = [null, { nested: true }, ["h"]];

test.each(
  labelledByWays.flatMap((over, at) =>
    labelledByWays
      .slice(at + 1)
      .filter(
        (under) => under !== "Modal attributes" && !(over === "Modal.Content" && under === "theme"),
      )
      .flatMap((under) => unwritten.map((label) => ({ over, under, label }))),
  ),
)(
  "the server names a Modal's dialog by the aria-labelledby given by $under under one that is $label given by $over",
  ({ over, under, label }) => {
    const { labelledBy } = dialogLabelOf(
      [
        { way: under, key: "aria-labelledby", label: "x" },
        { way: over, key: "aria-labelledby", label: label as never },
      ],
      true,
    );

    expect(labelledBy).toEqual(["x"]);
  },
);

test("each Modal.Title with no id of its own gets an id of its own, and the dialog names the first", () => {
  const { Modal } = library;
  const html = renderToString(() => (
    <Modal.Root withinPortal={false} opened>
      <Modal.Content>
        <Modal.Title>Profile</Modal.Title>
        <Modal.Title>Settings</Modal.Title>
        <Modal.Body>Body</Modal.Body>
      </Modal.Content>
    </Modal.Root>
  ));
  const ids = elementsOf(html)
    .filter((element) => element.tag === "h2")
    .flatMap((heading) => valuesOf(heading, "id"));
  const dialog = elementsOf(html).find((element) => valuesOf(element, "role")[0] === "dialog");

  expect(ids).toHaveLength(2);
  expect(new Set(ids).size, "distinct ids").toBe(2);
  expect(dialog === undefined ? [] : valuesOf(dialog, "aria-labelledby")).toEqual([ids[0]]);
});

test("the server describes a Modal by its Modal.Body, whose id a Modal with an id derives from it, and writes nothing of an open Modal in its portal", () => {
  const { Modal } = library;
  const html = renderToString(() => (
    <Modal withinPortal={false} opened id="profile" label="Profile">
      Body
    </Modal>
  ));
  const dialog = elementsOf(html).find((element) => valuesOf(element, "role")[0] === "dialog");
  if (dialog === undefined) throw new Error(`no dialog in ${html}`);
  const ids = elementsOf(html).flatMap((element) => valuesOf(element, "id"));
  expect(valuesOf(dialog, "aria-labelledby")).toEqual(["profile-title"]);
  expect(valuesOf(dialog, "aria-describedby")).toEqual(["profile-body"]);
  expect(ids).toEqual(expect.arrayContaining(["profile-title", "profile-body"]));
  expect(
    renderToString(() => (
      <Modal opened label="Profile">
        Body
      </Modal>
    )),
  ).not.toContain("dialog");
});
