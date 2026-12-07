import { expect } from "vite-plus/test";
import { fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["component", "mod", "variant", "size", "renderRoot"],
  parts: ["root"],
  variables: [],
  exports: [],
  factory: false,
} as const satisfies Reference;

const content = "Content";

const shared = sharedSuite({
  component: "Box",
  reference,
  fixture: (props) => unbuilt("Box", props, content),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "holds",
    size: "holds",
    attributes: "holds",
    "classes as a function": "foundations 5",
    "styles as a function": "foundations 5",
    "style as a list": "foundations 6",
    "style as a function": "foundations 6",
    renderRoot: "holds",
  },
});

export const boxSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      says: 'component="a" renders the root as a link that keeps the href it is given',
      about: "prop component",
      fixture: unbuilt("Box", { component: "a", href: "#test-link" }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
      },
      status: "holds",
    },
    {
      says: "mod writes a record's values, keeps a value a later falsy entry repeats, and drops a null, however deep the arrays nest",
      about: "prop mod",
      fixture: fixture("Box", { mod: { "data-test": "test" } }, content),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-test"), "mod's record").toBe("test");
        update({
          mod: [
            "test",
            { "data-test-2": "test-2" },
            [[[[[[{ "data-test-2": false, "data-test-3": null }]]]]]],
          ],
        });
        expect(root.hasAttribute("data-test"), "mod's string").toBe(true);
        expect(root.getAttribute("data-test-2"), "mod's falsy repeat").toBe("test-2");
        expect(root.hasAttribute("data-test-3"), "mod's null").toBe(false);
      },
      status: "holds",
    },
    {
      says: 'mod given ["active selected", { kept: "y" }] renders, writes data-kept and nothing for the key that is not an attribute name',
      about: "prop mod",
      fixture: fixture("Box", { mod: ["active selected", { kept: "y" }] }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-kept"), "mod's attribute name").toBe("y");
      },
      status: "holds",
    },
    {
      says: "with no variant the root has no data-variant",
      about: "prop variant",
      fixture: fixture("Box", {}, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-variant"), "data-variant").toBe(false);
      },
      status: "holds",
    },
    {
      says: 'size="xs" writes data-size="xs", and size={5} writes none',
      about: "prop size",
      fixture: fixture("Box", { size: "xs" }, content),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-size"), "data-size").toBe("xs");
        update({ size: 5 });
        expect(root.hasAttribute("data-size"), "data-size for a number").toBe(false);
      },
      status: "holds",
    },
    {
      says: "the root renderRoot returns carries the attributes, mod and style Box is given",
      about: "prop renderRoot",
      fixture: unbuilt(
        "Box",
        {
          renderRoot: linkRoot,
          mod: "test",
          "data-given": "given",
          style: { color: testColours.salmon },
        },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("href"), "renderRoot's own href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("data-test"), "mod").toBe(true);
        expect(getComputedStyle(root).color, "style").toBe(testColours.salmon);
      },
      status: "holds",
    },
  ],
};
