import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type Props,
  type Reference,
} from "#/spec/format.ts";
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
    "mod",
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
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

type OverlayEntry = FunctionEntry<typeof reference>;

type OverlayProps = Parameters<typeof fixture<"Overlay">>[1];

const content = "Content";

const { salmon, olive } = testColours;

const overlay = (props: OverlayProps = {}) => fixture("Overlay", props, content);

const nested = (outer: OverlayProps, inner: OverlayProps = {}) =>
  fixture("Overlay", outer, [overlay(inner)]);

function innerOf(root: HTMLElement): HTMLElement {
  const inner = root.firstElementChild;
  if (!(inner instanceof HTMLElement)) throw new Error("The outer Overlay holds no element.");
  return inner;
}

const breakpointPixels = { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 } as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

const centring = (root: HTMLElement) => [
  computed(root, "display"),
  computed(root, "align-items"),
  computed(root, "justify-content"),
];

function classNames(value: unknown): string[] {
  if (typeof value === "string") return value.split(/\s+/).filter(Boolean);
  if (Array.isArray(value)) return value.flatMap(classNames);
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([name, on]) => (on === true ? [name] : []));
  }
  return [];
}

function articleRoot({ class: given, ...props }: Props): HTMLElement {
  const article = document.createElement("article");
  article.classList.add(...classNames(given));
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === "string") article.setAttribute(name, value);
    if (value === true) article.setAttribute(name, "");
  }
  return article;
}

function paintOf(root: HTMLElement): number[] {
  const colour = computed(root, "background-color");
  const numbers = (colour.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  const [red = 0, green = 0, blue = 0, alpha = 1] = numbers;
  const scale = colour.startsWith("color(") ? 255 : 1;
  return [
    ...[red, green, blue].map((channel) => Math.round(channel * scale)),
    Math.round(alpha * 100) / 100,
  ];
}

const stylePropTable = [
  ["m", 1, "margin-top", "1px"],
  ["mx", 2, "margin-left", "2px"],
  ["my", 3, "margin-bottom", "3px"],
  ["mt", 4, "margin-top", "4px"],
  ["mb", 5, "margin-bottom", "5px"],
  ["ml", 6, "margin-left", "6px"],
  ["mr", 7, "margin-right", "7px"],
  ["ms", 8, "margin-left", "8px"],
  ["me", 9, "margin-right", "9px"],
  ["mis", 10, "margin-left", "10px"],
  ["mie", 11, "margin-right", "11px"],
  ["p", 1, "padding-top", "1px"],
  ["px", 2, "padding-left", "2px"],
  ["py", 3, "padding-bottom", "3px"],
  ["pt", 4, "padding-top", "4px"],
  ["pb", 5, "padding-bottom", "5px"],
  ["pl", 6, "padding-left", "6px"],
  ["pr", 7, "padding-right", "7px"],
  ["ps", 8, "padding-left", "8px"],
  ["pe", 9, "padding-right", "9px"],
  ["pis", 10, "padding-left", "10px"],
  ["pie", 11, "padding-right", "11px"],
  ["c", salmon, "color", salmon],
  ["bg", olive, "background-color", olive],
  ["opacity", 0.5, "opacity", "0.5"],
  ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
  ["fz", 13, "font-size", "13px"],
  ["fw", 700, "font-weight", "700"],
  ["lts", 3, "letter-spacing", "3px"],
  ["ta", "center", "text-align", "center"],
  ["lh", "21px", "line-height", "21px"],
  ["fs", "italic", "font-style", "italic"],
  ["tt", "uppercase", "text-transform", "uppercase"],
  ["td", "underline", "text-decoration-line", "underline"],
  ["w", 111, "width", "111px"],
  ["miw", 12, "min-width", "12px"],
  ["maw", 13, "max-width", "13px"],
  ["h", 14, "height", "14px"],
  ["mih", 15, "min-height", "15px"],
  ["mah", 16, "max-height", "16px"],
  ["bd", `2px solid ${salmon}`, "border-top-width", "2px"],
  ["bdrs", 7, "border-top-left-radius", "7px"],
  ["bgsz", "10px 20px", "background-size", "10px 20px"],
  ["bgp", "30px 40px", "background-position", "30px 40px"],
  ["bgr", "no-repeat", "background-repeat", "no-repeat"],
  ["bga", "fixed", "background-attachment", "fixed"],
  ["pos", "relative", "position", "relative"],
  ["top", 1, "top", "1px"],
  ["left", 2, "left", "2px"],
  ["bottom", 3, "bottom", "3px"],
  ["right", 4, "right", "4px"],
  ["inset", 5, "left", "5px"],
  ["display", "grid", "display", "grid"],
  ["flex", "1 1 7px", "flex-basis", "7px"],
] as const;

export const overlaySpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Overlay",
      reference,
      fixture: (props) => unbuilt("Overlay", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    {
      id: "Overlay.layout.covers",
      says: "with no props the root is a div that covers its positioned parent, at 0.6 black, with no data-fixed and no data-center",
      about: "prop component",
      fixture: overlay(),
      assert: ({ root }) => {
        const parent = root.offsetParent ?? document.documentElement;
        expect(root.localName, "root tag").toBe("div");
        expect(computed(root, "position"), "position").toBe("absolute");
        expect([root.offsetTop, root.offsetLeft], "corner").toEqual([0, 0]);
        expect(root.offsetWidth, "width").toBe(parent.clientWidth);
        expect(paintOf(root), "background").toEqual([0, 0, 0, 0.6]);
        expect(root.hasAttribute("data-fixed"), "data-fixed").toBe(false);
        expect(root.hasAttribute("data-center"), "data-center").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Overlay.layout.border-box",
      says: "the root counts its padding inside the width it is given",
      about: "every part",
      fixture: overlay({ w: 200, p: 12 }),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "Overlay.layout.unstyled",
      says: "unstyled drops the cover, the colour and the centring, and keeps the stable class and data-center",
      about: "every part",
      fixture: overlay({ unstyled: true, center: true }),
      assert: ({ root, classOf }) => {
        expect(computed(root, "position"), "position").toBe("static");
        expect(computed(root, "display"), "display").toBe("block");
        expect(paintOf(root)[3], "background alpha").toBe(0);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(root.hasAttribute("data-center"), "data-center").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Overlay.opacity.value",
      says: "backgroundOpacity sets the alpha of the colour, 0 and 1 included",
      about: "prop backgroundOpacity",
      fixture: overlay({ backgroundOpacity: 0.25 }),
      assert: ({ root, update }) => {
        expect(paintOf(root), "0.25").toEqual([0, 0, 0, 0.25]);
        update({ backgroundOpacity: 0 });
        expect(paintOf(root)[3], "0").toBe(0);
        update({ backgroundOpacity: 1 });
        expect(paintOf(root), "1").toEqual([0, 0, 0, 1]);
      },
      status: "holds",
    },
    {
      id: "Overlay.opacity.outside",
      says: "a backgroundOpacity above 1 or below 0 counts as 1 or 0 and keeps the colour",
      about: "prop backgroundOpacity",
      fixture: overlay({ color: "rgb(255, 0, 0)", backgroundOpacity: 1.5 }),
      assert: ({ root, update }) => {
        expect(paintOf(root), "1.5").toEqual([255, 0, 0, 1]);
        update({ backgroundOpacity: -0.2 });
        expect(paintOf(root)[3], "-0.2").toBe(0);
      },
      status: "holds",
      decision: "Q493",
    },
    {
      id: "Overlay.color.value",
      says: "color sets the colour that backgroundOpacity fades, 0.6 unless it is given",
      about: "prop color",
      fixture: overlay({ color: "rgb(255, 0, 0)" }),
      assert: ({ root, update }) => {
        expect(paintOf(root), "color alone").toEqual([255, 0, 0, 0.6]);
        update({ backgroundOpacity: 0.5 });
        expect(paintOf(root), "color and backgroundOpacity").toEqual([255, 0, 0, 0.5]);
        update({ color: "" });
        expect(paintOf(root), "a blank color").toEqual([0, 0, 0, 0.5]);
      },
      status: "holds",
    },
    {
      id: "Overlay.color.formats",
      says: "color takes a hex, hsl or oklch colour and a custom property",
      about: "prop color",
      fixture: overlay({ color: "#00ff00" }),
      assert: ({ root, update }) => {
        expect(paintOf(root), "hex").toEqual([0, 255, 0, 0.6]);
        update({ color: "hsl(240, 100%, 50%)" });
        expect(paintOf(root), "hsl").toEqual([0, 0, 255, 0.6]);
        update({ color: "oklch(1 0 0)" });
        expect(paintOf(root), "oklch").toEqual([255, 255, 255, 0.6]);
        update({ color: "var(--spec-colour)", style: { "--spec-colour": olive } });
        expect(paintOf(root), "a custom property").toEqual([128, 128, 0, 0.6]);
      },
      status: "holds",
    },
    {
      id: "Overlay.color.name",
      says: "color takes the name of a CSS colour",
      about: "prop color",
      fixture: overlay({ color: "red" }),
      assert: ({ root }) => {
        expect(paintOf(root), "red").toEqual([255, 0, 0, 0.6]);
      },
      status: "holds",
      decision: "Q493",
    },
    {
      id: "Overlay.color.own-alpha",
      says: "backgroundOpacity replaces the alpha that color carries",
      about: "prop color",
      fixture: overlay({ color: "rgba(255, 0, 0, 0.5)", backgroundOpacity: 0.8 }),
      assert: ({ root }) => {
        expect(paintOf(root)[3], "alpha").toBe(0.8);
      },
      status: { until: "Overlay 1", fails: "alpha: expected 0.4 to be 0.8" },
      decision: "Q493",
    },
    {
      id: "Overlay.gradient.replaces",
      says: "gradient replaces the colour and the opacity, and takes a list of images",
      about: "prop gradient",
      fixture: overlay({
        gradient: "linear-gradient(red, blue)",
        color: "rgb(0, 128, 0)",
        backgroundOpacity: 0.1,
      }),
      assert: ({ root, update }) => {
        expect(computed(root, "background-image"), "image").toBe(
          "linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))",
        );
        expect(paintOf(root)[3], "colour alpha").toBe(0);
        update({ gradient: "linear-gradient(red, blue), linear-gradient(blue, red)" });
        expect(computed(root, "background-image"), "two images").toBe(
          "linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255)), linear-gradient(rgb(0, 0, 255), rgb(255, 0, 0))",
        );
      },
      status: "holds",
    },
    {
      id: "Overlay.gradient.blank",
      says: "a blank gradient leaves the colour and the opacity",
      about: "prop gradient",
      fixture: overlay({ gradient: "  " }),
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "image").toBe("none");
        expect(paintOf(root), "background").toEqual([0, 0, 0, 0.6]);
      },
      status: "holds",
      decision: "Q493",
    },
    {
      id: "Overlay.blur.number",
      says: "blur as a number is pixels, written in rem",
      about: "prop blur",
      fixture: overlay({ blur: 4 }),
      assert: ({ root }) => {
        expect(computed(root, "--overlay-filter"), "variable").toBe("blur(0.25rem)");
        expect(computed(root, "backdrop-filter"), "backdrop-filter").toBe("blur(4px)");
      },
      status: "holds",
    },
    {
      id: "Overlay.blur.digits",
      says: "blur as a string of digits is pixels too",
      about: "prop blur",
      fixture: overlay({ blur: "4" }),
      assert: ({ root }) => {
        expect(computed(root, "backdrop-filter"), "backdrop-filter").toBe("blur(4px)");
      },
      status: "holds",
    },
    {
      id: "Overlay.blur.length",
      says: "blur as a CSS length or a custom property is the length of the filter",
      about: "prop blur",
      fixture: overlay({ blur: "0.5rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "backdrop-filter"), "a length").toBe("blur(8px)");
        update({ blur: "var(--spec-blur)", style: { "--spec-blur": "3px" } });
        expect(computed(root, "backdrop-filter"), "a custom property").toBe("blur(3px)");
      },
      status: "holds",
    },
    {
      id: "Overlay.blur.none",
      says: "blur 0, a blank blur and no blur write no filter",
      about: "variable --overlay-filter",
      fixture: overlay({ blur: 0 }),
      assert: ({ root, update }) => {
        for (const blur of [0, "", undefined]) {
          update({ blur });
          expect(computed(root, "--overlay-filter"), `variable for ${blur}`).toBe("");
          expect(computed(root, "backdrop-filter"), `filter for ${blur}`).toBe("none");
        }
      },
      status: "holds",
    },
    {
      id: "Overlay.z-index.default",
      says: "zIndex is 200 unless it is given",
      about: "prop zIndex",
      fixture: overlay(),
      assert: ({ root }) => {
        expect(computed(root, "z-index"), "default").toBe("200");
      },
      status: "holds",
    },
    {
      id: "Overlay.z-index.value",
      says: "zIndex is written as given, 0 included, not replaced by the default",
      about: "variable --overlay-z-index",
      fixture: overlay({ zIndex: 0 }),
      assert: ({ root, update }) => {
        expect(computed(root, "z-index"), "0").toBe("0");
        update({ zIndex: 1000 });
        expect(computed(root, "z-index"), "1000").toBe("1000");
        update({ zIndex: "auto" });
        expect(computed(root, "z-index"), "auto").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "Overlay.radius.length",
      says: "radius sets --overlay-radius on the root, a number as pixels, and is 0 unless it is given",
      about: "variable --overlay-radius",
      fixture: overlay(),
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-left-radius"), "no radius").toBe("0px");
        update({ radius: "10px" });
        expect(computed(root, "border-top-left-radius"), "a length").toBe("10px");
        update({ radius: 12 });
        expect(computed(root, "border-top-left-radius"), "a number").toBe("12px");
      },
      status: "holds",
    },
    {
      id: "Overlay.radius.scale",
      says: "radius takes each key of the radius scale, xs to xl, each rounder than the one before",
      about: "prop radius",
      fixture: overlay(),
      assert: ({ root, update }) => {
        const radii = ["xs", "sm", "md", "lg", "xl"].map((radius) => {
          update({ radius });
          return Number.parseFloat(computed(root, "border-top-left-radius"));
        });
        expect(radii[0], "xs").toBeGreaterThan(0);
        expect(new Set(radii).size, "distinct radii").toBe(radii.length);
        expect(
          radii.toSorted((one, other) => one - other),
          "radii in the order of the scale",
        ).toEqual(radii);
      },
      status: "holds",
    },
    {
      id: "Overlay.fixed.viewport",
      says: "fixed writes data-fixed and positions the root against the viewport, and turning it off takes both back",
      about: "prop fixed",
      fixture: overlay({ fixed: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-fixed"), "data-fixed").toBe(true);
        expect(computed(root, "position"), "position").toBe("fixed");
        update({ fixed: false });
        expect(root.hasAttribute("data-fixed"), "data-fixed for false").toBe(false);
        expect(computed(root, "position"), "position for false").toBe("absolute");
      },
      status: "holds",
    },
    {
      id: "Overlay.center.children",
      says: "center writes data-center and centres the children on both axes, and turning it off takes both back",
      about: "prop center",
      fixture: overlay({ center: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-center"), "data-center").toBe(true);
        expect(centring(root), "center").toEqual(["flex", "center", "center"]);
        update({ center: false });
        expect(root.hasAttribute("data-center"), "data-center for false").toBe(false);
        expect(centring(root), "center={false}").toEqual(["block", "normal", "normal"]);
      },
      status: "holds",
    },
    {
      id: "Overlay.nested.z-index",
      says: "an Overlay inside one with a zIndex is still at 200",
      about: "prop zIndex",
      fixture: nested({ zIndex: 5 }),
      assert: ({ root }) => {
        expect(computed(innerOf(root), "z-index"), "inner z-index").toBe("200");
      },
      status: "holds",
    },
    {
      id: "Overlay.nested.color",
      says: "an Overlay with a color or a backgroundOpacity inside one with a gradient shows its own colour and no gradient",
      about: "prop color",
      fixture: nested({ gradient: "linear-gradient(red, blue)" }, { color: "rgb(0, 128, 0)" }),
      assert: ({ root }) => {
        const inner = innerOf(root);
        expect(computed(inner, "background-image"), "inner image").toBe("none");
        expect(paintOf(inner), "inner background").toEqual([0, 128, 0, 0.6]);
      },
      status: "holds",
    },
    {
      id: "Overlay.nested.opacity",
      says: "an Overlay with only a backgroundOpacity inside a coloured one is black at that opacity",
      about: "prop backgroundOpacity",
      fixture: nested(
        { color: "rgb(255, 0, 0)", backgroundOpacity: 0.1 },
        { backgroundOpacity: 0.3 },
      ),
      assert: ({ root }) => {
        expect(paintOf(innerOf(root)), "inner background").toEqual([0, 0, 0, 0.3]);
      },
      status: "holds",
    },
    {
      id: "Overlay.variables.color",
      says: "--overlay-color from vars feeds the colour of the background",
      about: "variable --overlay-color",
      fixture: overlay({ vars: () => ({ root: { "--overlay-color": "rgb(0, 128, 0)" } }) }),
      assert: ({ root }) => {
        expect(paintOf(root), "background").toEqual([0, 128, 0, 0.6]);
      },
      status: "holds",
    },
    {
      id: "Overlay.variables.opacity",
      says: "--overlay-opacity from vars feeds the alpha of the background",
      about: "variable --overlay-opacity",
      fixture: overlay({ vars: () => ({ root: { "--overlay-opacity": "0.9" } }) }),
      assert: ({ root }) => {
        expect(paintOf(root), "background").toEqual([0, 0, 0, 0.9]);
      },
      status: "holds",
    },
    {
      id: "Overlay.variables.gradient",
      says: "--overlay-gradient from vars feeds the background image",
      about: "variable --overlay-gradient",
      fixture: overlay({
        vars: () => ({ root: { "--overlay-gradient": "linear-gradient(red, blue)" } }),
      }),
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "image").toContain("linear-gradient");
      },
      status: "holds",
    },
    {
      id: "Overlay.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Overlay", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Overlay.root.others",
      says: "an attribute Overlay does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Overlay", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Overlay.root.id",
      says: 'id="spec-overlay" lands on the root',
      about: "every part",
      fixture: fixture("Overlay", { id: "spec-overlay" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-overlay");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Overlay.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("Overlay", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies OverlayEntry;
    })(),
    {
      id: "Overlay.root.children",
      says: "children render inside the root",
      about: "prop children",
      fixture: fixture("Overlay", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Overlay.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: fixture("Overlay", {}, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Overlay.component.element",
      says: 'component="a" renders the root as a centring link that keeps the href it is given',
      about: "prop component",
      fixture: unbuilt("Overlay", { component: "a", href: "#test-link", center: true }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(centring(root), "centring").toEqual(["flex", "center", "center"]);
      },
      status: "holds",
    },
    {
      id: "Overlay.component.function",
      says: "component given a function renders what it returns, given the attributes and class Overlay puts on its root",
      about: "prop component",
      fixture: unbuilt("Overlay", { component: articleRoot, "data-given": "given", center: true }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.hasAttribute("data-center"), "data-center").toBe(true);
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Overlay.render-root.carries",
      says: "the root renderRoot returns carries the attributes, data-center and the centring Overlay gives it",
      about: "prop renderRoot",
      fixture: unbuilt(
        "Overlay",
        { renderRoot: linkRoot, center: true, "data-given": "given" },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("href"), "renderRoot's own href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("data-center"), "data-center").toBe(true);
        expect(centring(root), "centring").toEqual(["flex", "center", "center"]);
      },
      status: "holds",
    },
    {
      id: "Overlay.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Overlay", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Overlay.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Overlay",
        {
          style: [
            (theme: unknown) => ({
              color: olive,
              "border-top-color": theme === undefined ? "" : olive,
            }),
            () => ({ color: salmon }),
          ],
        },
        content,
      ),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Overlay.style.over-own",
      says: "style wins over the root's own position, colour and z-index",
      about: "prop style",
      fixture: overlay({
        style: { position: "relative", "background-color": olive, "z-index": 3 },
      }),
      assert: ({ root }) => {
        expect(computed(root, "position"), "position").toBe("relative");
        expect(paintOf(root), "background").toEqual([128, 128, 0, 1]);
        expect(computed(root, "z-index"), "z-index").toBe("3");
      },
      status: "holds",
    },
    {
      id: "Overlay.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it, centring, below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("Overlay", { center: true }, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("flex"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Overlay.visibility.visible-from",
      says: "visibleFrom shows the root, centring, at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("Overlay", { center: true }, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("flex"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Overlay.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Overlay", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("block");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Overlay.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Overlay", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("block");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Overlay.style-props.on-root",
      says: `each style prop, ${stylePropTable.map(([prop]) => prop).join(", ")}, sets its property on the root over the root's own, and the property takes back its value when the prop is taken away`,
      about: "every part",
      fixture: fixture("Overlay", {}, content),
      assert: ({ root, update }) => {
        for (const [prop, value, property, expected] of stylePropTable) {
          const baseline = computed(root, property);
          update({ [prop]: value });
          expect(computed(root, property), prop).toBe(expected);
          update({ [prop]: undefined });
          expect(computed(root, property), `${prop} taken away`).toBe(baseline);
        }
      },
      status: "holds",
    },
    {
      id: "Overlay.mod.string",
      says: 'mod="test" writes data-test on the root beside data-center',
      about: "prop mod",
      fixture: fixture("Overlay", { mod: "test", center: true }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-center"), "data-center").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Overlay.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("Overlay", { mod: { test: true, test2: false } }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Overlay.mod.over-center",
      says: "mod given a value for center writes it over the data-center Overlay writes for its own center",
      about: "prop mod",
      fixture: fixture("Overlay", { center: true, mod: { center: "from-the-mod" } }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-center"), "data-center").toBe("from-the-mod");
      },
      status: "holds",
    },
    {
      id: "Overlay.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("Overlay", { classes: { root: "test-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Overlay.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's centring",
      about: "every part",
      fixture: unbuilt(
        "Overlay",
        { styles: { root: { "font-size": "17px", "justify-content": "end" } } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "justify-content"), "styles.root over the centring").toBe("end");
      },
      status: "holds",
    },
    {
      id: "Overlay.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("Overlay", { "data-test": salmon }, content),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Overlay: {
                  styles: (_theme: unknown, props: Record<string, unknown>) => ({
                    root: { "outline-color": String(props["data-test"]) },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "theme styles").toBe(salmon);
      },
      status: "holds",
    },
  ],
};
