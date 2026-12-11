import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import { type FunctionSpec, type Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["size", "color", "type", "loaders", "children"],
  parts: ["root"],
  variables: ["--loader-size", "--loader-color"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const shared = sharedSuite({
  component: "Loader",
  reference,
  fixture: (props) => unbuilt("Loader", props),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "holds",
    size: "holds",
    attributes: "holds",
    vars: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    "static classes": "foundations 19",
    "static varsResolver": "foundations 20",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

export const loaderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      says: 'with no props a lone Loader renders a span with role="status", aria-label="Loading", and data-type="oval"',
      about: "prop type",
      fixture: fixture("Loader", {}),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("span");
        expect(root.getAttribute("role"), "role").toBe("status");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("Loading");
        expect(root.getAttribute("data-type"), "data-type").toBe("oval");
        expect(root.querySelector("svg")?.getAttribute("aria-hidden"), "svg hidden").toBe("true");
      },
      status: "holds",
    },
    {
      says: "aria-hidden={true} removes the default role and aria-label, and aria-label overrides the default name",
      about: "prop type",
      fixture: fixture("Loader", { "aria-label": "Saving" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("role"), "role with custom label").toBe("status");
        expect(root.getAttribute("aria-label"), "custom aria-label").toBe("Saving");
        update({ "aria-hidden": true, "aria-label": undefined });
        expect(root.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        expect(root.hasAttribute("role"), "no role when hidden").toBe(false);
        expect(root.hasAttribute("aria-label"), "no aria-label when hidden").toBe(false);
      },
      status: "holds",
    },
    {
      says: 'type="bars" and type="dots" switch the rendered SVG shape and data-type',
      about: "prop type",
      fixture: fixture("Loader", { type: "bars" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-type"), "bars data-type").toBe("bars");
        expect(root.querySelectorAll("rect").length, "bars rects").toBe(3);
        update({ type: "dots" });
        expect(root.getAttribute("data-type"), "dots data-type").toBe("dots");
        expect(root.querySelectorAll("circle").length, "dots circles").toBe(3);
      },
      status: "holds",
    },
    {
      says: "size sets width and height from the loader-size scale, from a pixel number in rem, or from a CSS length",
      about: "prop size",
      fixture: fixture("Loader", { size: "lg" }),
      assert: ({ root, update }) => {
        expect(computed(root, "width"), "lg width").toBe("32px");
        expect(computed(root, "height"), "lg height").toBe("32px");
        update({ size: 48 });
        expect(computed(root, "width"), "48px width").toBe("48px");
        update({ size: "3.5rem" });
        expect(computed(root, "width"), "3.5rem width").toBe("56px");
      },
      status: "holds",
    },
    {
      says: "--loader-size controls width and height on the root",
      about: "variable --loader-size",
      fixture: fixture("Loader", { style: { "--loader-size": "4rem" } }),
      assert: ({ root }) => {
        expect(computed(root, "width"), "custom --loader-size width").toBe("64px");
        expect(computed(root, "height"), "custom --loader-size height").toBe("64px");
      },
      status: "holds",
    },
    {
      says: "color paints the loader from a palette, a palette shade or a CSS colour",
      about: "prop color",
      fixture: fixture("Loader", { color: testColours.salmon }),
      assert: ({ root, update }) => {
        const path = root.querySelector("path");
        expect(path, "oval path").not.toBeNull();
        expect(path && getComputedStyle(path).stroke, "css colour").toBe(testColours.salmon);
        update({ color: "red.8" });
        const redStroke = path && getComputedStyle(path).stroke;
        expect(redStroke, "red.8 changes stroke").not.toBe(testColours.salmon);
        expect(redStroke, "red.8 paints a colour").not.toBe("none");
        update({ color: "blue.8" });
        expect(path && getComputedStyle(path).stroke, "blue.8 differs from red.8").not.toBe(
          redStroke,
        );
      },
      status: "holds",
    },
    {
      says: "--loader-color controls the loader's stroke colour",
      about: "variable --loader-color",
      fixture: fixture("Loader", { style: { "--loader-color": testColours.olive } }),
      assert: ({ root }) => {
        const path = root.querySelector("path");
        expect(path, "oval path").not.toBeNull();
        expect(path && getComputedStyle(path).stroke, "custom --loader-color").toBe(
          testColours.olive,
        );
      },
      status: "holds",
    },
    {
      says: "children replaces the built-in loader content",
      about: "prop children",
      fixture: fixture("Loader", {}, "Please wait"),
      assert: ({ root }) => {
        expect(root.textContent, "custom children").toBe("Please wait");
        expect(root.querySelector("svg"), "no built-in svg").toBeNull();
      },
      status: "holds",
    },
    {
      says: "loaders renders a custom component registered under the matching type",
      about: "prop loaders",
      fixture: fixture("Loader", {
        type: "custom",
        loaders: { custom: () => "Custom spinner" },
      }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-type"), "custom data-type").toBe("custom");
        expect(root.textContent, "custom loader content").toBe("Custom spinner");
        expect(root.querySelector("svg"), "no built-in svg").toBeNull();
      },
      status: "holds",
    },
    {
      says: "an unregistered type falls back to an animated oval loader",
      about: "prop type",
      fixture: fixture("Loader", { type: "unknown" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-type"), "unknown data-type").toBe("unknown");
        expect(root.getAttribute("data-builtin"), "fallback builtin").toBe("oval");
        expect(root.querySelector("svg"), "fallback svg").not.toBeNull();
        expect(computed(root, "animation-name"), "fallback animates").not.toBe("none");
      },
      status: "holds",
    },
    {
      says: "a loaders key set to undefined draws the built-in shape",
      about: "prop loaders",
      fixture: fixture("Loader", { type: "oval", loaders: { oval: undefined } }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-builtin"), "built-in shape").toBe("oval");
        expect(root.querySelector("svg"), "built-in svg").not.toBeNull();
      },
      status: "holds",
    },
    {
      says: "loaders ignores keys inherited from Object.prototype",
      about: "prop loaders",
      fixture: fixture("Loader", {
        type: "toString",
        loaders: { custom: () => "Custom spinner" },
      }),
      assert: ({ root }) => {
        expect(root.querySelector("svg"), "built-in fallback svg").not.toBeNull();
        expect(root.textContent, "no prototype string output").toBe("");
      },
      status: "holds",
    },
  ],
};
