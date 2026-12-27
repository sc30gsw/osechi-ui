import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { library, renderBuilt } from "#/tests/built-library.ts";
import { render } from "#/tests/fixture-markup.ts";
import { inputComponents, labelledInputComponents } from "#/tests/fixtures.ts";
import { type Element, elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

const { Accordion, Modal, Tabs } = library;
const created = createComponent as (component: unknown, props: object) => never;

const nullish = [undefined, null] as const;

const rootAttributes = (html: string) =>
  Object.fromEntries(
    rootElementOf(html).attributes.filter(([name]) => name !== "class" && name !== "_hk"),
  );

const picked = (html: string, names: readonly string[]) =>
  elementsOf(html)
    .map(({ attributes }) =>
      Object.fromEntries(attributes.filter(([name]) => names.includes(name))),
    )
    .filter((each) => Object.keys(each).length > 0);

const first = (html: string, found: (element: Element) => boolean) =>
  Object.fromEntries(elementsOf(html).find(found)?.attributes ?? []);

const isDialog = (element: Element) => valuesOf(element, "role")[0] === "dialog";
const isClose = (element: Element) => valuesOf(element, "data-slot")[0] === "dialog-close";

test.each([
  ["ButtonGroup", "role", "group"],
  ["IconButtonGroup", "role", "group"],
  ["Loader", "role", "status"],
  ["Loader", "aria-label", "Loading"],
  ["InputError", "aria-live", "polite"],
  ["Button", "data-variant", "filled"],
  ["IconButton", "data-variant", "filled"],
])("%s keeps its own %s when the consumer gives it as undefined or null", (name, key, own) => {
  expect(rootAttributes(render(name))[key], "unset").toBe(own);
  for (const value of nullish) {
    expect(rootAttributes(render(name, { [key]: value }))[key], String(value)).toBe(own);
  }
});

test.each([
  ["ButtonGroup", "role", "group"],
  ["IconButtonGroup", "role", "group"],
  ["Loader", "role", "status"],
  ["Loader", "aria-label", "Loading"],
  ["Button", "data-variant", "filled"],
  ["IconButton", "data-variant", "filled"],
])(
  "%s keeps its own %s when the consumer gives it a value that is not a string, a number or a boolean",
  (name, key, own) => {
    for (const value of [{}, ["x"]]) {
      expect(rootAttributes(render(name, { [key]: value }))[key], JSON.stringify(value)).toBe(own);
    }
  },
);

test.each(nullish)(
  "Accordion.Control and Accordion.Panel given id %s under an Accordion id keep the ids made from it",
  (id) => {
    const html = renderToString(() =>
      created(Accordion, {
        id: "faq",
        defaultValue: "a",
        get children() {
          return created(Accordion.Item, {
            value: "a",
            get children() {
              return [
                created(Accordion.Control, { id, children: "A" }),
                created(Accordion.Panel, { id, children: "P" }),
              ];
            },
          });
        },
      }),
    );
    expect(picked(html, ["id", "aria-labelledby"])).toEqual([
      { id: "faq" },
      { id: "faq-control-a" },
      { "aria-labelledby": "faq-control-a", id: "faq-panel-a" },
    ]);
  },
);

test.each(nullish)(
  "Tabs.Tab and Tabs.Panel given id %s under a Tabs id keep the ids made from it",
  (id) => {
    const html = renderToString(() =>
      created(Tabs, {
        id: "t",
        defaultValue: "a",
        get children() {
          return [
            created(Tabs.List, {
              get children() {
                return created(Tabs.Tab, { id, value: "a", children: "A" });
              },
            }),
            created(Tabs.Panel, { id, value: "a", children: "P" }),
          ];
        },
      }),
    );
    expect(picked(html, ["id"]).map((each) => each.id)).toEqual(["t", "t-tab-a", "t-panel-a"]);
  },
);

test.each([...nullish, "mine"])(
  "a Modal.Title given id %s is the element the dialog's aria-labelledby names",
  (id) => {
    const html = renderToString(() =>
      created(Modal.Root, {
        withinPortal: false,
        opened: true,
        get children() {
          return created(Modal.Content, {
            get children() {
              return created(Modal.Title, { id, children: "Profile" });
            },
          });
        },
      }),
    );
    const heading = first(html, ({ tag }) => tag === "h2");
    expect(heading.id).toEqual(expect.any(String));
    expect(first(html, isDialog)["aria-labelledby"]).toBe(heading.id);
  },
);

test.each(nullish)("the close button given aria-label %s keeps the name Close", (value) => {
  const throughModal = renderToString(() =>
    created(Modal, {
      withinPortal: false,
      opened: true,
      label: "Dialog",
      children: "Body",
      closeButtonProps: { "aria-label": value },
    }),
  );
  const asAPart = renderToString(() =>
    created(Modal.Root, {
      withinPortal: false,
      opened: true,
      get children() {
        return created(Modal.Content, {
          get children() {
            return created(Modal.CloseButton, { "aria-label": value });
          },
        });
      },
    }),
  );
  expect(first(throughModal, isClose)["aria-label"], "closeButtonProps").toBe("Close");
  expect(first(asAPart, isClose)["aria-label"], "Modal.CloseButton").toBe("Close");
});

test.each(nullish)(
  "the remove button of a Pill given aria-label %s keeps the name Remove",
  (value) => {
    const html = renderBuilt("Pill", {
      withRemoveButton: true,
      removeButtonProps: { "aria-label": value },
    });
    expect(first(html, ({ tag }) => tag === "button")["aria-label"]).toBe("Remove");
  },
);

test("an aria prop given in two cases keeps the one that holds a value, in either order", () => {
  const label = (props: Record<string, unknown>) =>
    rootAttributes(renderBuilt("Loader", props))["aria-label"];
  expect(label({ "ARIA-LABEL": undefined, "aria-label": "mine" })).toBe("mine");
  expect(label({ "aria-label": "mine", "ARIA-LABEL": undefined })).toBe("mine");
});

test.each(inputComponents)(
  "%s keeps the dir its attributes give the input and the element around it when the consumer gives dir as undefined or null, and a dir given wins",
  (name) => {
    const around = labelledInputComponents.includes(name) ? "wrapper" : "root";
    const directions = (props: object) =>
      picked(
        renderBuilt(name, {
          attributes: { [around]: { dir: "rtl" }, input: { dir: "rtl" } },
          ...props,
        }),
        ["dir"],
      );

    const inside = picked(renderBuilt(name, {}), ["dir"]);
    const both = (dir: string) => [{ dir }, { dir }, ...inside];
    expect(directions({}), "unset").toEqual(both("rtl"));
    for (const value of nullish) {
      expect(directions({ dir: value }), String(value)).toEqual(both("rtl"));
    }
    expect(directions({ dir: "ltr" }), "given").toEqual(both("ltr"));
  },
);
