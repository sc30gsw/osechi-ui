import { expect } from "vite-plus/test";
import { fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["component", "renderRoot"],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

const label = "Action";

const shared = sharedSuite({
  component: "UnstyledButton",
  reference,
  fixture: (props) => unbuilt("UnstyledButton", props, label),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "holds",
    size: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    renderRoot: "holds",
    "static classes": "foundations 19",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

export const unstyledButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      says: 'with no props the root is a native button with type="button"',
      about: "prop component",
      fixture: fixture("UnstyledButton", {}, label),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("button");
        expect(root.getAttribute("type"), "default button type").toBe("button");
      },
      status: "holds",
    },
    {
      says: 'type="submit" overrides the default button type',
      about: "prop component",
      fixture: fixture("UnstyledButton", { type: "submit" }, label),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "submit type").toBe("submit");
      },
      status: "holds",
    },
    {
      says: 'component="a" renders an anchor with no type attribute and keeps href',
      about: "prop component",
      fixture: unbuilt("UnstyledButton", { component: "a", href: "#action" }, label),
      assert: ({ root }) => {
        expect(root.localName, "anchor tag").toBe("a");
        expect(root.hasAttribute("type"), "no type on anchor").toBe(false);
        expect(root.getAttribute("href"), "href").toBe("#action");
      },
      status: "holds",
    },
    {
      says: "renderRoot renders the returned element with the root's attributes, mod and style",
      about: "prop renderRoot",
      fixture: unbuilt(
        "UnstyledButton",
        {
          renderRoot: linkRoot,
          mod: "active",
          "data-given": "yes",
          style: { color: testColours.salmon },
        },
        label,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot tag").toBe("a");
        expect(root.hasAttribute("type"), "no default type on renderRoot").toBe(false);
        expect(root.getAttribute("href"), "renderRoot href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "given attribute").toBe("yes");
        expect(root.hasAttribute("data-active"), "mod attribute").toBe(true);
        expect(getComputedStyle(root).color, "style").toBe(testColours.salmon);
      },
      status: "holds",
    },
  ],
};
