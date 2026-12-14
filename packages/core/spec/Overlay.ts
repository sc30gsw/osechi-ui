import { expect } from "vite-plus/test";
import { fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "backgroundOpacity",
    "color",
    "blur",
    "gradient",
    "zIndex",
    "radius",
    "center",
    "fixed",
    "children",
    "component",
    "renderRoot",
  ],
  parts: ["root"],
  variables: [
    "--overlay-color",
    "--overlay-gradient",
    "--overlay-opacity",
    "--overlay-filter",
    "--overlay-radius",
    "--overlay-z-index",
  ],
  exports: [],
} as const satisfies Reference;

const overlay = (props: Parameters<typeof fixture<"Overlay">>[1] = {}) => fixture("Overlay", props);

const shared = sharedSuite({
  component: "Overlay",
  reference,
  fixture: (props) => unbuilt("Overlay", props),
  statuses: { ...layoutStatuses, "static classes": "holds" },
});

const channelsOf = (colour: string): number[] => {
  const numbers = (colour.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  const [red = 0, green = 0, blue = 0, alpha = 1] = numbers;
  const scale = colour.startsWith("color(") ? 255 : 1;
  return [red * scale, green * scale, blue * scale, alpha].map(
    (value) => Math.round(value * 100) / 100,
  );
};

export const overlaySpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      says: "with no props the root is a div that covers its positioned parent, at 0.6 black",
      about: "prop component",
      fixture: overlay(),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(root.localName, "root tag").toBe("div");
        expect(style.position, "position").toBe("absolute");
        expect(style.top, "top").toBe("0px");
        expect(style.left, "left").toBe("0px");
        expect(channelsOf(style.backgroundColor), "background").toEqual([0, 0, 0, 0.6]);
        expect(root.hasAttribute("data-fixed"), "data-fixed").toBe(false);
        expect(root.hasAttribute("data-center"), "data-center").toBe(false);
      },
      status: "holds",
    },
    {
      says: "backgroundOpacity sets the alpha of the colour",
      about: "prop backgroundOpacity",
      fixture: overlay({ backgroundOpacity: 0.25 }),
      assert: ({ root }) => {
        expect(channelsOf(getComputedStyle(root).backgroundColor), "background").toEqual([
          0, 0, 0, 0.25,
        ]);
      },
      status: "holds",
    },
    {
      says: "color sets the colour that backgroundOpacity fades",
      about: "prop color",
      fixture: overlay({ color: "rgb(255, 0, 0)", backgroundOpacity: 0.5 }),
      assert: ({ root }) => {
        expect(channelsOf(getComputedStyle(root).backgroundColor), "background").toEqual([
          255, 0, 0, 0.5,
        ]);
      },
      status: "holds",
    },
    {
      says: "gradient replaces the colour and the opacity",
      about: "prop gradient",
      fixture: overlay({ gradient: "linear-gradient(red, blue)", backgroundOpacity: 0.1 }),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.backgroundImage, "image").toContain("linear-gradient");
        expect(channelsOf(style.backgroundColor)[3], "colour alpha").toBe(0);
      },
      status: "holds",
    },
    {
      says: "a blank gradient leaves the colour and the opacity",
      about: "prop gradient",
      fixture: overlay({ gradient: "  " }),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.backgroundImage, "image").toBe("none");
        expect(channelsOf(style.backgroundColor), "background").toEqual([0, 0, 0, 0.6]);
      },
      status: "holds",
    },
    {
      says: "blur as a number is pixels on the backdrop filter",
      about: "prop blur",
      fixture: overlay({ blur: 4 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--overlay-filter"), "variable").toBe(
          "blur(4px)",
        );
      },
      status: "holds",
    },
    {
      says: "blur as a string is the length of the filter",
      about: "prop blur",
      fixture: overlay({ blur: "0.5rem" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--overlay-filter"), "variable").toBe(
          "blur(0.5rem)",
        );
      },
      status: "holds",
    },
    {
      says: "blur 0 writes no filter",
      about: "variable --overlay-filter",
      fixture: overlay({ blur: 0 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--overlay-filter"), "variable").toBe("");
      },
      status: "holds",
    },
    {
      says: "zIndex is 200 unless it is given",
      about: "prop zIndex",
      fixture: overlay(),
      assert: ({ root }) => {
        expect(getComputedStyle(root).zIndex, "default").toBe("200");
      },
      status: "holds",
    },
    {
      says: "zIndex 0 is written, not replaced by the default",
      about: "variable --overlay-z-index",
      fixture: overlay({ zIndex: 0 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).zIndex, "z-index").toBe("0");
      },
      status: "holds",
    },
    {
      says: "radius sets --overlay-radius on the root",
      about: "variable --overlay-radius",
      fixture: overlay({ radius: "10px" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).borderTopLeftRadius, "radius").toBe("10px");
      },
      status: "holds",
    },
    {
      says: "fixed writes data-fixed and positions the root against the viewport",
      about: "prop fixed",
      fixture: overlay({ fixed: true }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-fixed"), "data-fixed").toBe(true);
        expect(getComputedStyle(root).position, "position").toBe("fixed");
      },
      status: "holds",
    },
    {
      says: "center writes data-center and centres the children",
      about: "prop center",
      fixture: fixture("Overlay", { center: true }, "Loading"),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(root.hasAttribute("data-center"), "data-center").toBe(true);
        expect(style.display, "display").toBe("flex");
        expect(style.alignItems, "align-items").toBe("center");
        expect(style.justifyContent, "justify-content").toBe("center");
        expect(root.textContent, "children").toBe("Loading");
      },
      status: "holds",
    },
    {
      says: "radius takes a scale key and gives the root that radius",
      about: "prop radius",
      fixture: overlay({ radius: "xl" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).borderTopLeftRadius, "radius").not.toBe("0px");
      },
      status: "holds",
    },
    {
      says: "the children are rendered inside the root",
      about: "prop children",
      fixture: fixture("Overlay", {}, "Inside"),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe("Inside");
      },
      status: "holds",
    },
    {
      says: "--overlay-color feeds the colour of the background",
      about: "variable --overlay-color",
      fixture: overlay({ vars: () => ({ root: { "--overlay-color": "rgb(0, 128, 0)" } }) }),
      assert: ({ root }) => {
        expect(channelsOf(getComputedStyle(root).backgroundColor), "background").toEqual([
          0, 128, 0, 0.6,
        ]);
      },
      status: "holds",
    },
    {
      says: "--overlay-opacity feeds the alpha of the background",
      about: "variable --overlay-opacity",
      fixture: overlay({ vars: () => ({ root: { "--overlay-opacity": "0.9" } }) }),
      assert: ({ root }) => {
        expect(channelsOf(getComputedStyle(root).backgroundColor), "background").toEqual([
          0, 0, 0, 0.9,
        ]);
      },
      status: "holds",
    },
    {
      says: "--overlay-gradient feeds the background image",
      about: "variable --overlay-gradient",
      fixture: overlay({
        vars: () => ({ root: { "--overlay-gradient": "linear-gradient(red, blue)" } }),
      }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).backgroundImage, "image").toContain("linear-gradient");
      },
      status: "holds",
    },
    {
      says: 'component="section" renders that element',
      about: "prop component",
      fixture: unbuilt("Overlay", { component: "section" }),
      assert: ({ root }) => {
        expect(root.localName, "tag").toBe("section");
      },
      status: "holds",
    },
    {
      says: "renderRoot renders the returned element with the root's attributes, mod and style",
      about: "prop renderRoot",
      fixture: unbuilt("Overlay", {
        renderRoot: linkRoot,
        mod: "active",
        "data-given": "yes",
        style: { color: testColours.salmon },
      }),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot tag").toBe("a");
        expect(root.getAttribute("data-given"), "given attribute").toBe("yes");
        expect(root.hasAttribute("data-active"), "mod attribute").toBe(true);
        expect(getComputedStyle(root).color, "style").toBe(testColours.salmon);
      },
      status: "holds",
    },
  ],
};
