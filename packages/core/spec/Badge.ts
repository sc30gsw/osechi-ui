import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  elementRoot,
  paletteNames,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "component",
    "size",
    "circle",
    "radius",
    "color",
    "variant",
    "gradient",
    "autoContrast",
    "leftSection",
    "rightSection",
    "fullWidth",
    "children",
  ],
  parts: ["root", "section", "label"],
  variables: [
    "--badge-height",
    "--badge-padding-x",
    "--badge-fz",
    "--badge-radius",
    "--badge-bg",
    "--badge-color",
    "--badge-bd",
    "--badge-dot-color",
  ],
  exports: ["Badge"],
} as const satisfies Reference;

type BadgeEntry = FunctionEntry<typeof reference>;

const label = "New";
const badge = (props: Props = {}) => unbuilt("Badge", props, label);
const small = (props: Props) => badge({ size: "sm", ...props });
const { olive, salmon } = testColours;

const variants = [
  "default",
  "dot",
  "filled",
  "light",
  "outline",
  "transparent",
  "white",
  "gradient",
] as const;

const namedLengths = {
  xs: ["16px", "4px", "10px"],
  sm: ["20px", "4px", "12px"],
  md: ["24px", "8px", "12px"],
  lg: ["28px", "12px", "14px"],
  xl: ["32px", "16px", "16px"],
} as const;

const sizeVariables = ["--badge-height", "--badge-padding-x", "--badge-fz"] as const;

const lengthsOf = (root: HTMLElement) =>
  ["height", "padding-left", "font-size"].map((property) => computed(root, property));

const dotOf = (root: HTMLElement) => getComputedStyle(root, "::before");

const borderOf = (root: HTMLElement) =>
  ["width", "style", "color"].map((name) => computed(root, `border-top-${name}`));

const variantEntries: BadgeEntry[] = [
  ...variants.map((variant): BadgeEntry => ({
    id: `Badge.variant.${variant}`,
    says: `variant="${variant}" writes data-variant="${variant}" on the root`,
    about: "prop variant",
    fixture: badge({ variant }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
    },
    status: "holds",
  })),
  {
    id: "Badge.variant.unset",
    says: 'with no variant the root has data-variant="filled"',
    about: "prop variant",
    fixture: badge(),
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe("filled");
    },
    status: "holds",
  },
  {
    id: "Badge.color.unset",
    says: "with no color and no variant the root is painted as a filled one in the primary colour, blue",
    about: "prop color",
    fixture: badge(),
    assert: ({ root, update }) => {
      const paint = () => ["background-color", "color"].map((name) => computed(root, name));
      const unset = paint();
      update({ variant: "filled", color: "blue" });
      expect(paint(), "filled and blue").toEqual(unset);
      update({ color: "red" });
      expect(paint(), "red").not.toEqual(unset);
    },
    status: "holds",
  },
  {
    id: "Badge.color.palettes",
    says: "every palette name paints a filled root in a colour of its own",
    about: "prop color",
    fixture: badge({ variant: "filled" }),
    assert: ({ root, update }) => {
      const painted = paletteNames.map((color) => {
        update({ color });
        return computed(root, "background-color");
      });
      expect(new Set(painted).size, "colours").toBe(paletteNames.length);
    },
    status: "holds",
  },
  {
    id: "Badge.color.value",
    says: "color paints a filled root in a CSS colour or a palette's shade",
    about: "prop color",
    fixture: badge({ variant: "filled", color: olive }),
    assert: ({ root, update }) => {
      expect(computed(root, "background-color"), "a CSS colour").toBe(olive);
      update({ color: "red.8" });
      const shade = computed(root, "background-color");
      expect(shade, "a shade").not.toBe(olive);
      update({ color: "red" });
      expect(computed(root, "background-color"), "the palette's own").not.toBe(shade);
    },
    status: "holds",
  },
  ...(
    [
      ["bg", "background-color"],
      ["color", "color"],
    ] as const
  ).map(([name, property]): BadgeEntry => ({
    id: `Badge.color.variable-${name}`,
    says: `--badge-${name} holds the ${property} of the root's color and variant, and vars gives another`,
    about: `variable --badge-${name}`,
    fixture: badge({ variant: "light", color: "red" }),
    assert: ({ root, update }) => {
      const own = computed(root, property);
      expect(computedAs(property, computed(root, `--badge-${name}`)), "its value").toBe(own);
      update({ vars: () => ({ root: { [`--badge-${name}`]: salmon } }) });
      expect(computed(root, property), "vars").toBe(salmon);
    },
    status: "holds",
  })),
  {
    id: "Badge.color.border",
    says: "--badge-bd is the whole border: an outline Badge has a solid border of its color, and vars gives another width, style and colour",
    about: "variable --badge-bd",
    fixture: badge({ variant: "outline", color: olive }),
    assert: ({ root, update }) => {
      expect(borderOf(root), "a variant and a color").toEqual(["1px", "solid", olive]);
      update({ vars: () => ({ root: { "--badge-bd": `3px dashed ${salmon}` } }) });
      expect(borderOf(root), "vars").toEqual(["3px", "dashed", salmon]);
    },
    status: "holds",
  },
  {
    id: "Badge.gradient.image",
    says: 'variant="gradient" with gradient draws a linear gradient as its background image, and another variant draws none',
    about: "prop gradient",
    fixture: badge({ variant: "gradient", gradient: { from: "red", to: "blue", deg: 90 } }),
    assert: ({ root, update }) => {
      expect(computed(root, "background-image"), "the gradient").toMatch(/^linear-gradient\(90deg/);
      update({ variant: "filled" });
      expect(computed(root, "background-image"), "a filled Badge").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Badge.auto-contrast.default",
    says: "autoContrast is on unless false is given: a filled yellow Badge's text is the one autoContrast picks",
    about: "prop autoContrast",
    fixture: badge({ color: "yellow" }),
    assert: ({ root, update }) => {
      const unset = computed(root, "color");
      update({ autoContrast: false });
      expect(computed(root, "color"), "the text without autoContrast").not.toBe(unset);
      update({ autoContrast: true });
      expect(computed(root, "color"), "the text with autoContrast").toBe(unset);
    },
    status: "holds",
  },
  {
    id: "Badge.dot.color",
    says: 'variant="dot" draws a dot of the color before the label, sets --badge-dot-color to it and keeps the text the page\'s, and another variant draws no dot and leaves the variable unset',
    about: "variable --badge-dot-color",
    fixture: badge({ variant: "dot", color: olive }),
    assert: ({ root, update }) => {
      expect(dotOf(root).content, "the dot").toBe('""');
      expect(dotOf(root).backgroundColor, "the dot's colour").toBe(olive);
      expect(computedAs("color", computed(root, "--badge-dot-color")), "the variable").toBe(olive);
      expect(computed(root, "color"), "the text").not.toBe(olive);
      update({ variant: "light" });
      expect(dotOf(root).content, "a light Badge's dot").toBe("none");
      expect(computed(root, "--badge-dot-color"), "a light Badge's variable").toBe("");
    },
    status: "holds",
  },
  {
    id: "Badge.dot.unset-color",
    says: 'variant="dot" with no color draws the dot in the primary colour',
    about: "prop variant",
    fixture: badge({ variant: "dot" }),
    assert: ({ root, update }) => {
      const unset = dotOf(root).backgroundColor;
      update({ color: "blue" });
      expect(dotOf(root).backgroundColor, "blue").toBe(unset);
      update({ color: "red" });
      expect(dotOf(root).backgroundColor, "red").not.toBe(unset);
    },
    status: "holds",
  },
  {
    id: "Badge.dot.over-left-section",
    says: "a dot Badge draws its dot in place of its left section, which it leaves out, unstyled or not, and another variant brings the section back",
    about: "prop variant",
    fixture: badge({ variant: "dot", leftSection: "L", rightSection: "R" }),
    assert: ({ root, all, update }) => {
      const sections = () => all({ part: "section" }).map((section) => section.textContent);
      expect(sections(), "a dot Badge's sections").toEqual(["R"]);
      expect(root.hasAttribute("data-with-left-section"), "data-with-left-section").toBe(false);
      update({ unstyled: true });
      expect(sections(), "an unstyled dot Badge's sections").toEqual(["R"]);
      update({ variant: "light", unstyled: false });
      expect(sections(), "a light Badge's sections").toEqual(["L", "R"]);
      expect(root.hasAttribute("data-with-left-section"), "a light Badge's").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Badge.dot.beside-section",
    says: "a dot Badge with a right section keeps the dot, the label and the section on one line, the label taking the width that is left",
    about: "prop variant",
    fixture: badge({ variant: "dot", rightSection: "R", w: 200 }),
    assert: ({ root, at }) => {
      const section = at({ part: "section" }).getBoundingClientRect();
      const text = at({ part: "label" }).getBoundingClientRect();
      const box = root.getBoundingClientRect();
      expect(text.top, "the label's line").toBeLessThan(section.bottom);
      expect(text.bottom, "the section's line").toBeGreaterThan(section.top);
      const beforeText = [
        getComputedStyle(root).borderLeftWidth,
        getComputedStyle(root).paddingLeft,
        dotOf(root).width,
      ].reduce((sum, length) => sum + Number.parseFloat(length), 0);
      expect(text.left - box.left, "after the dot").toBeGreaterThan(beforeText);
      expect(text.right <= section.left, "before the right section").toBe(true);
      expect(text.width, "the label's width").toBeGreaterThan(120);
    },
    status: "holds",
  },
];

const sizeEntries: BadgeEntry[] = [
  {
    id: "Badge.size.scale",
    says: "each size from xs to xl gives the root its own height, padding and font size, and no size gives it md's",
    about: "prop size",
    fixture: badge(),
    assert: ({ root, update }) => {
      expect(lengthsOf(root), "no size").toEqual(namedLengths.md);
      for (const [size, lengths] of Object.entries(namedLengths)) {
        update({ size });
        expect(lengthsOf(root), size).toEqual(lengths);
      }
    },
    status: "holds",
  },
  {
    id: "Badge.size.named",
    says: 'size="lg" writes data-size="lg" on the root, and no size writes none',
    about: "prop size",
    fixture: badge({ size: "lg" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("data-size"), "data-size").toBe("lg");
      update({ size: undefined });
      expect(root.hasAttribute("data-size"), "data-size with no size").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Badge.size.length",
    says: "a size of 40 or 2.5rem gives the root that height, padding and font size",
    about: "prop size",
    fixture: badge({ size: 40 }),
    assert: ({ root, update }) => {
      expect(lengthsOf(root), "a number of pixels").toEqual(["40px", "40px", "40px"]);
      update({ size: "2.5rem" });
      expect(lengthsOf(root), "a CSS length").toEqual(["40px", "40px", "40px"]);
    },
    status: "holds",
  },
  ...(
    [
      ["height", "height"],
      ["padding-x", "padding-left"],
      ["fz", "font-size"],
    ] as const
  ).map(([name, property]): BadgeEntry => ({
    id: `Badge.size.variable-${name}`,
    says: `size="lg" sets the root's ${property} through --badge-${name}, and vars sets another`,
    about: `variable --badge-${name}`,
    fixture: badge({ size: "lg" }),
    assert: ({ root, update }) => {
      const own = computed(root, property);
      expect(computedAs("width", computed(root, `--badge-${name}`)), "the variable").toBe(own);
      update({ vars: () => ({ root: { [`--badge-${name}`]: "27px" } }) });
      expect(computed(root, property), "from vars").toBe("27px");
    },
    status: "holds",
  })),
  {
    id: "Badge.size.unstyled",
    says: "unstyled drops the look and keeps the variables that size sets",
    about: "prop size",
    fixture: badge({ unstyled: true, size: "lg" }),
    assert: ({ root }) => {
      expect(computed(root, "padding-left"), "the look").toBe("0px");
      expect(
        sizeVariables.map((variable) => computedAs("width", computed(root, variable))),
        "lg",
      ).toEqual(namedLengths.lg);
    },
    status: "holds",
  },
  {
    id: "Badge.radius.scale",
    says: "each radius from xs to xl gives the root that step of the radius scale, and 10 gives it 10 pixels, through --badge-radius",
    about: "variable --badge-radius",
    fixture: badge(),
    assert: ({ root, update }) => {
      const given = [...Object.entries(radiusLengths), [10, "10px"] as const];
      for (const [radius, length] of given) {
        update({ radius });
        expect(computed(root, "border-top-left-radius"), String(radius)).toBe(length);
        expect(
          computedAs("width", computed(root, "--badge-radius")),
          `${radius} in --badge-radius`,
        ).toBe(length);
      }
    },
    status: "holds",
  },
  {
    id: "Badge.radius.unset",
    says: "with no radius the ends of a Badge are half circles at every named size and at a length above 32 pixels, whatever the theme's default radius is",
    about: "prop radius",
    fixture: { ...badge(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root, update }) => {
      for (const size of [...Object.keys(namedLengths), 48]) {
        update({ size });
        const radius = Number.parseFloat(computed(root, "border-top-left-radius"));
        expect(radius, String(size)).toBeGreaterThanOrEqual(root.offsetHeight / 2);
      }
    },
    status: "holds",
  },
  {
    id: "Badge.circle.shape",
    says: "circle writes data-circle and makes the root a circle, as wide as it is high with no padding, at a named size and at a given length",
    about: "prop circle",
    fixture: badge({ circle: true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-circle"), "data-circle").toBe(true);
      for (const size of ["md", 48] as const) {
        update({ size });
        expect(root.offsetWidth, `width at ${size}`).toBe(root.offsetHeight);
        expect(
          Number.parseFloat(computed(root, "border-top-left-radius")),
          `radius at ${size}`,
        ).toBeGreaterThanOrEqual(root.offsetHeight / 2);
        expect(computed(root, "padding-left"), `padding at ${size}`).toBe("0px");
      }
      update({ circle: false });
      expect(root.hasAttribute("data-circle"), "data-circle after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Badge.circle.in-a-row",
    says: "in a flex row too narrow for it a circle keeps its width, and a Badge that is not one gives way",
    about: "prop circle",
    fixture: badge({ circle: true }),
    assert: ({ root, update }) => {
      root.parentElement?.style.setProperty("display", "flex");
      root.parentElement?.style.setProperty("width", "20px");
      expect(root.offsetWidth, "circle").toBe(root.offsetHeight);
      update({ circle: false });
      expect(root.offsetWidth, "no circle").toBe(20);
    },
    status: "holds",
  },
  {
    id: "Badge.circle.over-radius",
    says: "a radius beside circle changes nothing",
    about: "prop circle",
    fixture: badge({ circle: true }),
    assert: ({ root, update }) => {
      const round = computed(root, "border-top-left-radius");
      update({ radius: "xs" });
      expect(computed(root, "border-top-left-radius"), "with a radius").toBe(round);
    },
    status: "holds",
  },
];

const rootEntries: BadgeEntry[] = [
  {
    id: "Badge.component.default",
    says: "with no component the root is a div",
    about: "prop component",
    fixture: badge(),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("div");
    },
    status: "holds",
  },
  {
    id: "Badge.component.element",
    says: 'as component="a" the root is a link that keeps its href and has no underline',
    about: "prop component",
    fixture: badge({ component: "a", href: "#badge" }),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("a");
      expect(root.getAttribute("href"), "href").toBe("#badge");
      expect(computed(root, "text-decoration-line"), "underline").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Badge.component.function",
    says: "component given a function renders what it returns, given the attributes and class Badge puts on its root",
    about: "prop component",
    fixture: badge({ component: elementRoot("article"), "data-given": "given" }),
    assert: ({ root, classOf }) => {
      expect(root.localName, "the root").toBe("article");
      expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
      expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Badge.root.children",
    says: "children render inside the label part, inside the root",
    about: "prop children",
    fixture: badge(),
    assert: ({ root, at, all }) => {
      expect(at({ part: "label" }).parentElement, "the label's parent").toBe(root);
      expect(at({ part: "label" }).textContent, "the label").toBe(label);
      expect(all({ part: "section" }).length, "sections").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Badge.label.truncated",
    says: "a label longer than the root stays on one line and ends in an ellipsis, and the sections keep their width",
    about: "part label",
    fixture: unbuilt("Badge", { w: 60, leftSection: "Left" }, "A label that is far too long"),
    assert: ({ root, at }) => {
      const text = at({ part: "label" });
      const section = at({ part: "section" });
      expect(text.scrollWidth, "the label's text").toBeGreaterThan(text.clientWidth);
      expect(computed(text, "text-overflow"), "text-overflow").toBe("ellipsis");
      expect(section.scrollWidth, "the section's text").toBe(section.clientWidth);
      expect(root.offsetHeight, "the height").toBe(24);
    },
    status: "holds",
  },
  {
    id: "Badge.full-width.data",
    says: "fullWidth writes data-block on the root, and false removes it",
    about: "prop fullWidth",
    fixture: badge({ fullWidth: true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-block"), "data-block").toBe(true);
      update({ fullWidth: false });
      expect(root.hasAttribute("data-block"), "data-block after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Badge.full-width.width",
    says: "a full-width Badge is as wide as the block it is in, its padding and border counted, and one that is not is as wide as its content",
    about: "prop fullWidth",
    fixture: badge({ fullWidth: true }),
    assert: ({ root, update }) => {
      const block = document.createElement("div");
      root.before(block);
      const { offsetWidth } = block;
      block.remove();
      expect(root.offsetWidth, "the width").toBe(offsetWidth);
      update({ fullWidth: false });
      expect(root.offsetWidth, "the content's width").toBeLessThan(offsetWidth / 2);
    },
    status: "holds",
  },
  ...(["left", "right"] as const).map((side): BadgeEntry => ({
    id: `Badge.section.${side}`,
    says: `${side}Section renders a section part with data-position="${side}" ${side === "left" ? "before" : "after"} the label, and writes data-with-${side}-section`,
    about: `prop ${side}Section`,
    fixture: badge({ [`${side}Section`]: `test-${side}` }),
    assert: ({ root, at }) => {
      const section = at({ part: "section" });
      const next = side === "left" ? section.nextElementSibling : section.previousElementSibling;
      expect(section.getAttribute("data-position"), "data-position").toBe(side);
      expect(section.textContent, "the section").toBe(`test-${side}`);
      expect(next, "beside the section").toBe(at({ part: "label" }));
      expect(root.hasAttribute(`data-with-${side}-section`), "the root's attribute").toBe(true);
    },
    status: "holds",
  })),
  {
    id: "Badge.section.at-the-ends",
    says: "in a Badge wider than its content the sections are at its ends and the label fills what is between them",
    about: "part section",
    fixture: badge({ w: 200, leftSection: "L", rightSection: "R" }),
    assert: ({ root, all }) => {
      const box = root.getBoundingClientRect();
      const [left, right] = all({ part: "section" }).map((section) =>
        section.getBoundingClientRect(),
      );
      expect((left?.left ?? 0) - box.left, "the left section").toBeCloseTo(9, 0);
      expect(box.right - (right?.right ?? 0), "the right section").toBeCloseTo(9, 0);
    },
    status: "holds",
  },
  {
    id: "Badge.section.nothing",
    says: "a section of false, null or an empty string renders no section part, and 0 renders one",
    about: "prop leftSection",
    fixture: badge({ leftSection: false, rightSection: "" }),
    assert: ({ root, all, update }) => {
      expect(all({ part: "section" }).length, "false and an empty string").toBe(0);
      expect(root.hasAttribute("data-with-left-section"), "data-with-left-section").toBe(false);
      update({ leftSection: null, rightSection: 0 });
      expect(
        all({ part: "section" }).map((section) => section.textContent),
        "null and 0",
      ).toEqual(["0"]);
      expect(root.hasAttribute("data-with-right-section"), "data-with-right-section").toBe(true);
    },
    status: "holds",
    decision: "Q46",
  },
  {
    id: "Badge.accessibility.axe",
    says: "axe finds no violation in a Badge with both sections",
    about: "export Badge",
    fixture: badge({ variant: "light", leftSection: "L", rightSection: "R" }),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
];

export const badgeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Badge",
      reference,
      fixture: (props) => badge({ leftSection: "L", rightSection: "R", ...props }),
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "Button 3",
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
    }),
    ...rootPromises<typeof reference>("Badge", small),
    {
      id: "Badge.unstyled.keeps",
      says: "unstyled drops the look of every part and keeps their stable classes and the data attributes",
      about: "every part",
      fixture: badge({ unstyled: true, size: "lg", leftSection: "L" }),
      assert: ({ root, parts, update }) => {
        expect(computed(root, "background-color"), "unstyled").toBe("rgba(0, 0, 0, 0)");
        expect(computed(root, "display"), "display").toBe("block");
        expect(parts(), "parts").toEqual(["label", "root", "section"]);
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
        expect(root.hasAttribute("data-with-left-section"), "data-with-left-section").toBe(true);
        update({ unstyled: false });
        expect(computed(root, "display"), "unstyled={false}").toBe("inline-grid");
      },
      status: "holds",
    },
    ...rootEntries,
    ...variantEntries,
    ...sizeEntries,
  ],
};
