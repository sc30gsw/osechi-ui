import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { OsechiProvider, Popover, type PopoverProps } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

const rendered = (view: () => JSX.Element) =>
  renderToString(() => <OsechiProvider>{view()}</OsechiProvider>);

function attributesOf(html: string, tag: string) {
  const found = elementsOf(html).filter((element) => element.tag === tag);
  expect(found).toHaveLength(1);
  return Object.fromEntries(found[0].attributes);
}

const opened = (props: PopoverProps) => (
  <Popover id="menu" defaultOpened {...props}>
    <Popover.Target>{(target) => <button {...target}>Target</button>}</Popover.Target>
    <Popover.Dropdown>
      <p>Content</p>
    </Popover.Dropdown>
  </Popover>
);

test("the server writes the props a function child is given", () => {
  const html = rendered(() => opened({ withinPortal: false }));
  expect(attributesOf(html, "button")).toMatchObject({
    id: "menu",
    "aria-haspopup": "dialog",
    "aria-expanded": "true",
    "aria-controls": "menu-dropdown",
  });
});

test("the server writes an element child as it is, with no ARIA attribute", () => {
  const html = rendered(() => (
    <Popover id="menu">
      <Popover.Target>
        <button class="mine">Target</button>
      </Popover.Target>
    </Popover>
  ));
  const { class: classes, ...rest } = attributesOf(html, "button");
  expect(classes).toBe("mine");
  expect(Object.keys(rest).filter((name) => name === "id" || name.startsWith("aria-"))).toEqual([]);
});

test("the server refuses text and several elements as a target, and takes one element among what shows nothing", () => {
  const target = (children: () => unknown) => () =>
    rendered(() => (
      <Popover>
        <Popover.Target>{children() as never}</Popover.Target>
      </Popover>
    ));
  expect(target(() => [false, null, "", <button type="button">One</button>])()).toContain("One");
  expect(target(() => "text")).toThrow("Popover.Target takes one element");
  expect(target(() => [<i>1</i>, <i>2</i>])).toThrow("Popover.Target takes one element");
});

test("a Popover.Group adds nothing to the page", () => {
  const one = () => opened({ withinPortal: false });
  expect(rendered(() => <Popover.Group>{one()}</Popover.Group>)).toBe(rendered(one));
});

test("the server writes an open dropdown in place, and nothing of one in a portal", () => {
  expect(rendered(() => opened({ withinPortal: false }))).toContain("<p>Content</p>");
  expect(rendered(() => opened({}))).not.toContain("Content");
});
