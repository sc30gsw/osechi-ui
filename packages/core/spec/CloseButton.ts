import { expect, vi } from "vite-plus/test";
import {
  computed,
  elementRoot,
  fixture,
  radiusLengths,
  testColours,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type PropsOf,
  type Reference,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["size", "radius", "iconSize", "icon", "variant", "disabled", "component", "renderRoot"],
  parts: ["root"],
  variables: ["--cb-size", "--cb-radius", "--cb-icon-size"],
  exports: ["CloseIcon"],
} as const satisfies Reference;

const closeButton = (props: Record<string, unknown> = {}) =>
  fixture("CloseButton", { "aria-label": "Close", ...props });

const closeAnchor = (props: Record<string, unknown>) =>
  unbuilt("CloseButton", { component: "a", href: "#close", "aria-label": "Close", ...props });

const iconOf = (root: HTMLElement) => root.querySelector("svg") as SVGSVGElement;

const iconBox = (root: HTMLElement) => {
  const icon = root.querySelector("svg");
  return icon === null ? undefined : [computed(icon, "width"), computed(icon, "height")];
};

const closeIconRef = vi.fn();

const closeIconIn = (box: PropsOf<"Box">, props: PropsOf<"CloseIcon"> = {}) =>
  fixture("Box", box, [fixture("CloseIcon", props)]);

const closeSizes = { xs: "18px", sm: "22px", md: "28px", lg: "34px", xl: "44px" } as const;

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
    ...rootPromises<typeof reference>("CloseButton", (props) =>
      unbuilt("CloseButton", { "aria-label": "Close", ...props }),
    ),
    {
      id: "CloseButton.root.children",
      says: "children render inside the root after the icon",
      about: "every part",
      fixture: fixture("CloseButton", {}, "Dismiss"),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe("Dismiss");
        expect(root.firstElementChild?.localName, "the icon first").toBe("svg");
      },
      status: "holds",
    },
    ...(["subtle", "transparent"] as const).map((variant): FunctionEntry<typeof reference> => ({
      id: `CloseButton.children.fit.${variant}`,
      says: `a ${variant} CloseButton grows to hold its children`,
      about: "every part",
      fixture: fixture("CloseButton", { variant }, "Dismiss"),
      assert: ({ root }) => {
        const button = root.getBoundingClientRect();
        const text = (root.lastElementChild as HTMLElement).getBoundingClientRect();
        expect(text.right, "the end of the text").toBeLessThanOrEqual(button.right);
        expect(text.left, "the start of the text").toBeGreaterThan(button.left);
      },
      status: "holds",
    })),
    {
      id: "CloseButton.icon.beside-children",
      says: "the icon keeps its size beside children wider than the button",
      about: "prop icon",
      fixture: fixture("CloseButton", { iconSize: 12 }, "A long label"),
      assert: ({ root, update }) => {
        expect(iconBox(root), "an iconSize").toEqual(["12px", "12px"]);
        update({ iconSize: "50%" });
        expect(iconBox(root), "an iconSize in percent").toEqual(["14px", "14px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.accessibility.axe",
      says: "a CloseButton named by aria-label and one named by its children have no accessibility violation",
      about: "every part",
      fixture: closeButton(),
      assert: async ({ update, axe }) => {
        expect(await axe(), "named by aria-label").toEqual([]);
        update({ "aria-label": undefined, children: "Close" });
        expect(await axe(), "named by its children").toEqual([]);
      },
      status: "holds",
    },
    (() => {
      const seen: string[] = [];
      return {
        id: "CloseButton.events.handlers",
        says: "onFocus, onClick and onBlur are each called once as the root takes focus, is clicked and loses focus",
        about: "every part",
        fixture: closeButton({
          onFocus: () => seen.push("focus"),
          onClick: () => seen.push("click"),
          onBlur: () => seen.push("blur"),
        }),
        assert: ({ root }) => {
          seen.length = 0;
          root.focus();
          root.click();
          root.blur();
          expect(seen, "calls").toEqual(["focus", "click", "blur"]);
        },
        status: "holds",
      } satisfies FunctionEntry<typeof reference>;
    })(),
    {
      id: "CloseButton.component.function",
      says: "component given a function renders what it returns, given the attributes and class CloseButton puts on its root, and no type",
      about: "prop component",
      fixture: unbuilt("CloseButton", {
        component: elementRoot("article"),
        "aria-label": "Close",
        "data-given": "given",
      }),
      assert: ({ root, classOf }) => {
        expect(root.localName, "the root").toBe("article");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("type"), "type").toBe(false);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "CloseButton.render-root.type",
      says: 'a button that renderRoot returns with the props it is given has type="button", as with no renderRoot',
      about: "prop renderRoot",
      fixture: unbuilt("CloseButton", { renderRoot: elementRoot("button"), "aria-label": "Close" }),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type under renderRoot").toBe("button");
      },
      status: "holds",
    },
    {
      id: "CloseButton.size.scale",
      says: "each size from xs to xl makes the root a square of 18, 22, 28, 34 or 44 pixels, no size one of 28, and the icon takes seven tenths of it",
      about: "prop size",
      fixture: closeButton(),
      assert: ({ root, update }) => {
        expect(computed(root, "width"), "no size").toBe(closeSizes.md);
        for (const [size, side] of Object.entries(closeSizes)) {
          update({ size });
          expect([computed(root, "width"), computed(root, "height")], size).toEqual([side, side]);
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
          for (const length of iconBox(root) ?? []) {
            expect(Number.parseFloat(length), `${size}'s icon`).toBeCloseTo(
              Number.parseFloat(side) * 0.7,
              1,
            );
          }
        }
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.percentage",
      says: "an iconSize in percent is that share of the button, so half of 28 pixels is 14",
      about: "prop iconSize",
      fixture: closeButton({ iconSize: "50%" }),
      assert: ({ root, update }) => {
        expect(iconBox(root), "the icon").toEqual(["14px", "14px"]);
        update({ iconSize: "calc(50% + 2px)" });
        expect(iconBox(root), "a share and a length").toEqual(["16px", "16px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.font-relative",
      says: "an iconSize in em is that many of the button's font size, counted once",
      about: "prop iconSize",
      fixture: closeButton({ size: "xl", iconSize: "2em" }),
      assert: ({ root }) => {
        expect(iconBox(root), "the icon").toEqual(["32px", "32px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.font-size",
      says: "fz leaves the icon at its size, with and without an iconSize",
      about: "prop iconSize",
      fixture: closeButton(),
      assert: ({ root, update }) => {
        const unset = iconBox(root);
        update({ fz: 40 });
        expect(iconBox(root), "no iconSize").toEqual(unset);
        update({ iconSize: 12 });
        expect(iconBox(root), "an iconSize").toEqual(["12px", "12px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.consumer-style",
      says: "a --cb-icon-size the caller's style or styles gives sizes the icon over an iconSize, one in percent among them",
      about: "variable --cb-icon-size",
      fixture: unbuilt("CloseButton", {
        "aria-label": "Close",
        iconSize: "50%",
        style: { "--cb-icon-size": "10px" },
      }),
      assert: ({ root, update }) => {
        expect(iconBox(root), "style").toEqual(["10px", "10px"]);
        update({ style: undefined, styles: { root: { "--cb-icon-size": "12px" } } });
        expect(iconBox(root), "styles").toEqual(["12px", "12px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.vars",
      says: "--cb-icon-size given through vars sizes the icon, with and without an iconSize",
      about: "variable --cb-icon-size",
      fixture: unbuilt("CloseButton", {
        "aria-label": "Close",
        vars: () => ({ root: { "--cb-icon-size": "10px" } }),
      }),
      assert: ({ root, update }) => {
        expect(iconBox(root), "no iconSize").toEqual(["10px", "10px"]);
        update({ iconSize: 20 });
        expect(iconBox(root), "an iconSize").toEqual(["10px", "10px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.unstyled",
      says: "unstyled drops the button's look and keeps the iconSize it is given",
      about: "prop iconSize",
      fixture: closeButton({ unstyled: true, iconSize: 12 }),
      assert: ({ root }) => {
        expect(iconBox(root), "the icon").toEqual(["12px", "12px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.custom-icon",
      says: "a custom icon and the children have the md font size, 16 pixels, whatever the iconSize and the size",
      about: "prop iconSize",
      fixture: unbuilt("CloseButton", { icon: "X", iconSize: 40, "aria-label": "Close" }, "Label"),
      assert: ({ root, update }) => {
        expect(computed(root, "font-size"), "an iconSize").toBe("16px");
        update({ iconSize: undefined, size: "xl" });
        expect(computed(root, "font-size"), "a size").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon.nothing",
      says: "an icon of false, null or an empty string leaves the default icon, and 0 replaces it",
      about: "prop icon",
      fixture: closeButton({ icon: false }),
      assert: ({ root, update }) => {
        for (const icon of [false, null, ""]) {
          update({ icon });
          expect(root.querySelector("svg"), `an icon of ${JSON.stringify(icon)}`).not.toBeNull();
        }
        update({ icon: 0 });
        expect(root.querySelector("svg"), "an icon of 0").toBeNull();
        expect(root.textContent, "an icon of 0").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "CloseButton.radius.scale",
      says: "each radius from xs to xl gives the root that step of the radius scale, and no radius makes it round",
      about: "prop radius",
      fixture: closeButton(),
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-left-radius"), "no radius").toBe("9999px");
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), radius).toBe(length);
        }
      },
      status: "holds",
    },
    {
      id: "CloseButton.data-disabled.data",
      says: "data-disabled writes data-disabled and no disabled attribute, false removes it, and false beside disabled leaves the one disabled writes",
      about: "prop disabled",
      fixture: closeButton({ "data-disabled": true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
        update({ "data-disabled": false });
        expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
        update({ disabled: true });
        expect(root.hasAttribute("data-disabled"), "data-disabled beside disabled").toBe(true);
      },
      status: "holds",
    },
    {
      id: "CloseButton.data-disabled.value",
      says: "data-disabled keeps the string it is given, and attributes.root gives it when the prop is left out, a prop of false winning over it",
      about: "prop disabled",
      fixture: closeButton({ attributes: { root: { "data-disabled": "true" } } }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-disabled"), "from attributes").toBe("true");
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
        update({ "data-disabled": false });
        expect(root.hasAttribute("data-disabled"), "false over attributes").toBe(false);
        update({ "data-disabled": "soon", attributes: undefined });
        expect(root.getAttribute("data-disabled"), "a string").toBe("soon");
        update({ "data-disabled": "" });
        expect(root.getAttribute("data-disabled"), "an empty string").toBe("");
      },
      status: "holds",
    },
    {
      id: "CloseButton.unstyled.keeps",
      says: "unstyled drops the look and keeps the stable class, the type, the data attributes and the icon",
      about: "every part",
      fixture: closeButton({ unstyled: true, ...still }),
      assert: ({ root, container, classOf, update }) => {
        const native = document.createElement("button");
        container.append(native);
        const browserLook = computed(native, "background-color");
        native.remove();
        expect(computed(root, "background-color"), "unstyled").toBe(browserLook);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("data-variant"), "data-variant").toBe("subtle");
        expect(root.querySelector("svg"), "the icon").not.toBeNull();
        update({ unstyled: false });
        expect(computed(root, "background-color"), "unstyled={false}").not.toBe(browserLook);
      },
      status: "holds",
    },
    {
      id: "CloseButton.component.default",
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
      id: "CloseButton.variant.default",
      says: 'variant defaults to "subtle" and writes data-variant="subtle"',
      about: "prop variant",
      fixture: closeButton(),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "default variant").toBe("subtle");
      },
      status: "holds",
    },
    {
      id: "CloseButton.variant.transparent",
      says: 'variant="transparent" writes data-variant="transparent"',
      about: "prop variant",
      fixture: closeButton({ variant: "transparent" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "transparent variant").toBe("transparent");
      },
      status: "holds",
    },
    {
      id: "CloseButton.size.named",
      says: "size accepts named steps xs..xl and writes data-size",
      about: "prop size",
      fixture: closeButton({ size: "lg" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
      },
      status: "holds",
    },
    {
      id: "CloseButton.size.number",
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
      id: "CloseButton.icon-size.length",
      says: "iconSize overrides the icon dimensions",
      about: "prop iconSize",
      fixture: closeButton({ iconSize: "1.5rem" }),
      assert: ({ root }) => {
        expect(iconBox(root), "the icon").toEqual(["24px", "24px"]);
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon-size.variable",
      says: "iconSize sets --cb-icon-size on the root",
      about: "variable --cb-icon-size",
      fixture: closeButton({ iconSize: 20 }),
      assert: ({ root }) => {
        expect(computed(root, "--cb-icon-size"), "--cb-icon-size").toBe(pixelsInRem(20));
      },
      status: "holds",
    },
    {
      id: "CloseButton.radius.named",
      says: "radius overrides the default circular border-radius",
      about: "prop radius",
      fixture: closeButton({ radius: "xs" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).borderTopLeftRadius, "border-radius").not.toBe("9999px");
      },
      status: "holds",
    },
    {
      id: "CloseButton.radius.variable",
      says: "radius sets --cb-radius on the root",
      about: "variable --cb-radius",
      fixture: closeButton({ radius: "0px" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).borderTopLeftRadius, "border-radius").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "CloseButton.icon.custom",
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
      id: "CloseButton.disabled.attributes",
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
      id: "CloseButton.component.element",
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
      id: "CloseButton.render-root.carries",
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
        expect(root.getAttribute("href"), "renderRoot href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "given attribute").toBe("yes");
        expect(root.hasAttribute("data-active"), "mod attribute").toBe(true);
        expect(getComputedStyle(root).color, "style").toBe(testColours.salmon);
      },
      status: "holds",
    },
    {
      id: "CloseButton.data-disabled.pointer-events",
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
      id: "CloseButton.disabled.link",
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
      id: "CloseButton.type.given",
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
      id: "CloseButton.type.from-attributes",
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
      id: "CloseButton.type.link-from-attributes",
      says: "a type of undefined leaves the type attributes.root gives a link",
      about: "prop component",
      fixture: closeAnchor({ type: undefined, attributes: { root: { type: "text/html" } } }),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type from attributes").toBe("text/html");
      },
      status: "holds",
    },
    {
      id: "CloseButton.attributes.native",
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
      id: "CloseButton.disabled.native",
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
      id: "CloseButton.data-disabled.enabled",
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
      id: "CloseButton.disabled.link-aria",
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
      id: "CloseButton.render-root.disabled",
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
    {
      id: "CloseButton.close-icon.size",
      says: "size is the width and the height of a CloseIcon, 10% being a tenth of the element that holds it, and a style of its own changes neither",
      about: "export CloseIcon",
      fixture: closeIconIn({ w: 200, h: 200 }, { size: "10%" }),
      assert: ({ root, update }) => {
        expect(iconBox(root), "a share").toEqual(["20px", "20px"]);
        update(
          { size: "12px", style: { width: "3px", height: "3px", color: testColours.olive } },
          1,
        );
        expect(iconBox(root), "a length over a style").toEqual(["12px", "12px"]);
        expect(computed(iconOf(root), "color"), "the rest of the style").toBe(testColours.olive);
        update({ style: "width: 3px; height: 3px" }, 1);
        expect(iconBox(root), "a length over a style in text").toEqual(["12px", "12px"]);
      },
      status: "holds",
      decision: "Q534",
    },
    {
      id: "CloseButton.close-icon.default-size",
      says: "a CloseIcon with no size takes 70% of the element that holds it, or the --cb-icon-size it stands under",
      about: "export CloseIcon",
      fixture: closeIconIn({ w: 40, h: 40 }),
      assert: ({ root, update }) => {
        expect(iconBox(root), "no size").toEqual(["28px", "28px"]);
        update({ style: { "--cb-icon-size": "10px" } });
        expect(iconBox(root), "under --cb-icon-size").toEqual(["10px", "10px"]);
      },
      status: "holds",
      decision: "Q534",
    },
    {
      id: "CloseButton.close-icon.root",
      says: "a CloseIcon is one svg that takes the attributes, the class and the ref of an svg, and draws in the text colour what a CloseButton draws",
      about: "export CloseIcon",
      fixture: fixture("Box", { style: { color: testColours.salmon } }, [
        fixture("CloseIcon", {
          id: "given",
          class: "spec-consumer",
          ref: (element: SVGSVGElement) => closeIconRef(element),
        }),
        closeButton(),
      ]),
      assert: ({ root }) => {
        const icon = iconOf(root);
        const paths = [...root.querySelectorAll("path")];
        const [drawn, drawnByCloseButton] = paths.map((path) => path.getAttribute("d"));
        expect(icon.id, "its id").toBe("given");
        expect(icon.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(closeIconRef.mock.calls, "what ref got").toEqual([[icon]]);
        expect(drawn, "its drawing").toBe(drawnByCloseButton);
        expect(
          paths.map((path) => computed(path, "fill")),
          "the colours",
        ).toContain(testColours.salmon);
      },
      status: "holds",
      decision: "Q534",
    },
    {
      id: "CloseButton.close-icon.accessibility",
      says: 'a CloseIcon is hidden from assistive technology, and one given role="img", a name and aria-hidden="false" is an image with no accessibility violation',
      about: "export CloseIcon",
      fixture: closeIconIn({}, { size: "1rem" }),
      assert: async ({ root, update, axe }) => {
        expect(iconOf(root).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        update({ role: "img", "aria-label": "Closed", "aria-hidden": "false" }, 1);
        expect(iconOf(root).getAttribute("aria-hidden"), "the given aria-hidden").toBe("false");
        expect(await axe(), "a named image").toEqual([]);
      },
      status: "holds",
      decision: "Q534",
    },
  ],
};
