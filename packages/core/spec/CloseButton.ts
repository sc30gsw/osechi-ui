import { expect } from "vite-plus/test";
import { fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["size", "radius", "iconSize", "icon", "variant", "disabled", "component", "renderRoot"],
  parts: ["root"],
  variables: ["--cb-size", "--cb-radius", "--cb-icon-size"],
  exports: [],
} as const satisfies Reference;

const closeButton = (props: Record<string, unknown> = {}) =>
  fixture("CloseButton", { "aria-label": "Close", ...props });

const closeAnchor = (props: Record<string, unknown>) =>
  unbuilt("CloseButton", { component: "a", href: "#close", "aria-label": "Close", ...props });

const calls = { onDisabled: 0, onDataDisabled: 0, onRenderRoot: 0 };

const shared = sharedSuite({
  component: "CloseButton",
  reference,
  fixture: (props) => unbuilt("CloseButton", { "aria-label": "Close", ...props }),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "holds",
    size: "holds",
    vars: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    renderRoot: "holds",
    "static classes": "holds",
    "static varsResolver": "foundations 20",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

export const closeButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      says: 'with no props the root is a native button with type="button" and an aria-hidden SVG icon',
      about: "prop component",
      fixture: closeButton(),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("button");
        expect(root.getAttribute("type"), "default button type").toBe("button");
        const svg = root.querySelector("svg");
        expect(svg, "default SVG icon").not.toBeNull();
        expect(svg?.getAttribute("aria-hidden"), "decorative SVG").toBe("true");
      },
      status: "holds",
    },
    {
      says: 'variant defaults to "subtle" and writes data-variant="subtle"',
      about: "prop variant",
      fixture: closeButton(),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "default variant").toBe("subtle");
      },
      status: "holds",
    },
    {
      says: 'variant="transparent" writes data-variant="transparent"',
      about: "prop variant",
      fixture: closeButton({ variant: "transparent" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "transparent variant").toBe("transparent");
      },
      status: "holds",
    },
    {
      says: "size accepts named steps xs..xl and writes data-size",
      about: "prop size",
      fixture: closeButton({ size: "lg" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
      },
      status: "holds",
    },
    {
      says: "numeric size converts pixels to rem on --cb-size",
      about: "variable --cb-size",
      fixture: closeButton({ size: 36 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).width, "width at size=36").toBe("36px");
        expect(getComputedStyle(root).height, "height at size=36").toBe("36px");
      },
      status: "holds",
    },
    {
      says: "iconSize overrides the icon dimensions",
      about: "prop iconSize",
      fixture: closeButton({ iconSize: "1.5rem" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).fontSize, "icon font-size").toBe("24px");
      },
      status: "holds",
    },
    {
      says: "iconSize sets --cb-icon-size on the root",
      about: "variable --cb-icon-size",
      fixture: closeButton({ iconSize: 20 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).fontSize, "icon font-size").toBe("20px");
      },
      status: "holds",
    },
    {
      says: "radius overrides the default circular border-radius",
      about: "prop radius",
      fixture: closeButton({ radius: "xs" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).borderTopLeftRadius, "border-radius").not.toBe("9999px");
      },
      status: "holds",
    },
    {
      says: "radius sets --cb-radius on the root",
      about: "variable --cb-radius",
      fixture: closeButton({ radius: "0px" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).borderTopLeftRadius, "border-radius").toBe("0px");
      },
      status: "holds",
    },
    {
      says: "icon replaces the default SVG icon",
      about: "prop icon",
      fixture: closeButton({ icon: "X" }),
      assert: ({ root }) => {
        expect(root.querySelector("svg"), "no default SVG").toBeNull();
        expect(root.textContent, "custom icon text").toBe("X");
      },
      status: "holds",
    },
    {
      says: "disabled sets both disabled and data-disabled on the button",
      about: "prop disabled",
      fixture: closeButton({ disabled: true }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "native disabled").toBe(true);
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      },
      status: "holds",
    },
    {
      says: 'component="a" renders an anchor with no type attribute and keeps href',
      about: "prop component",
      fixture: unbuilt("CloseButton", { component: "a", href: "#close", "aria-label": "Close" }),
      assert: ({ root }) => {
        expect(root.localName, "anchor tag").toBe("a");
        expect(root.hasAttribute("type"), "no type on anchor").toBe(false);
        expect(root.getAttribute("href"), "href").toBe("#close");
      },
      status: "holds",
    },
    {
      says: "renderRoot renders the returned element with the root's attributes, mod and style",
      about: "prop renderRoot",
      fixture: unbuilt("CloseButton", {
        renderRoot: linkRoot,
        "aria-label": "Close",
        mod: "active",
        "data-given": "yes",
        style: { color: testColours.salmon },
      }),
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
    {
      says: "data-disabled keeps pointer events enabled so tooltips and cursor still work",
      about: "prop disabled",
      fixture: unbuilt("CloseButton", { "data-disabled": true, "aria-label": "Close" }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(getComputedStyle(root).pointerEvents, "pointer-events").not.toBe("none");
      },
      status: "holds",
    },
    {
      says: 'disabled on component="a" sets aria-disabled without disabled and prevents click activation',
      about: "prop disabled",
      fixture: unbuilt("CloseButton", {
        component: "a",
        href: "#close",
        disabled: true,
        "aria-label": "Close",
      }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "no native disabled on anchor").toBe(false);
        expect(root.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        let defaultPrevented = false;
        const event = new MouseEvent("click", { bubbles: true, cancelable: true });
        root.dispatchEvent(event);
        defaultPrevented = event.defaultPrevented;
        expect(defaultPrevented, "click defaultPrevented").toBe(true);
      },
      status: "holds",
    },
    {
      says: 'a type it is given is the native button\'s type, and a type of undefined or null leaves type="button"',
      about: "prop component",
      fixture: closeButton({ type: "submit" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("type"), "given type").toBe("submit");
        update({ type: undefined });
        expect(root.getAttribute("type"), "type of undefined").toBe("button");
        update({ type: null });
        expect(root.getAttribute("type"), "type of null").toBe("button");
      },
      status: "holds",
    },
    {
      says: "a type of undefined leaves the type attributes.root gives",
      about: "prop component",
      fixture: closeButton({ type: undefined, attributes: { root: { type: "submit" } } }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("type"), "type from attributes").toBe("submit");
        update({ type: "reset" });
        expect(root.getAttribute("type"), "type given as a prop").toBe("reset");
        update({ type: null });
        expect(root.getAttribute("type"), "type of null").toBe("submit");
      },
      status: "holds",
    },
    {
      says: "a type of undefined leaves the type attributes.root gives a link",
      about: "prop component",
      fixture: closeAnchor({ type: undefined, attributes: { root: { type: "text/html" } } }),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type from attributes").toBe("text/html");
      },
      status: "holds",
    },
    {
      says: "attributes.root gives the native button its type and its disabled attribute, with no data-disabled",
      about: "prop component",
      fixture: closeButton({ attributes: { root: { type: "reset", disabled: true } } }),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type from attributes").toBe("reset");
        expect(root.hasAttribute("disabled"), "disabled from attributes").toBe(true);
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(false);
      },
      status: "holds",
    },
    {
      says: "a disabled native button carries no aria-disabled, tabindex, role or data-slot, takes no focus and calls no onClick, and false undoes it",
      about: "prop disabled",
      fixture: closeButton({ disabled: true, onClick: () => (calls.onDisabled += 1) }),
      assert: ({ root, update }) => {
        for (const name of ["aria-disabled", "tabindex", "role", "data-slot"]) {
          expect(root.hasAttribute(name), name).toBe(false);
        }
        root.focus();
        expect(document.activeElement === root, "focused while disabled").toBe(false);
        const before = calls.onDisabled;
        root.click();
        expect(calls.onDisabled - before, "onClick while disabled").toBe(0);
        update({ disabled: false });
        expect(root.hasAttribute("disabled"), "disabled after false").toBe(false);
        expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
        root.focus();
        expect(document.activeElement === root, "focused after false").toBe(true);
        root.click();
        expect(calls.onDisabled - before, "onClick after false").toBe(1);
      },
      status: "holds",
    },
    {
      says: "data-disabled leaves the button enabled: no disabled attribute, and a click calls onClick",
      about: "prop disabled",
      fixture: closeButton({ "data-disabled": true, onClick: () => (calls.onDataDisabled += 1) }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
        expect(root.hasAttribute("aria-disabled"), "aria-disabled").toBe(false);
        const before = calls.onDataDisabled;
        root.click();
        expect(calls.onDataDisabled - before, "onClick").toBe(1);
      },
      status: "holds",
    },
    {
      says: 'disabled on component="a" says aria-disabled="true" over a given "false" and keeps the link focusable',
      about: "prop disabled",
      fixture: closeAnchor({ disabled: true, "aria-disabled": "false" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        expect(root.hasAttribute("tabindex"), "tabindex").toBe(false);
        expect(root.hasAttribute("role"), "role").toBe(false);
        root.focus();
        expect(document.activeElement === root, "focused while disabled").toBe(true);
        update({ disabled: false });
        expect(root.getAttribute("aria-disabled"), "the given aria-disabled").toBe("false");
      },
      status: "holds",
    },
    {
      says: "disabled on an element renderRoot returns sets aria-disabled without disabled, stops the click's default and calls no onClick",
      about: "prop renderRoot",
      fixture: unbuilt("CloseButton", {
        renderRoot: linkRoot,
        disabled: true,
        onClick: () => (calls.onRenderRoot += 1),
        "aria-label": "Close",
      }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
        expect(root.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        const event = new MouseEvent("click", { bubbles: true, cancelable: true });
        const before = calls.onRenderRoot;
        root.dispatchEvent(event);
        expect(event.defaultPrevented, "click defaultPrevented").toBe(true);
        expect(calls.onRenderRoot - before, "onClick").toBe(0);
      },
      status: "holds",
    },
  ],
};
