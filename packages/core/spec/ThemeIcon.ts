import { expect } from "vite-plus/test";
import { computed, computedAs, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["size", "color", "radius", "gradient", "children", "autoContrast", "variant"],
  parts: ["root"],
  variables: ["--ti-size", "--ti-radius", "--ti-bg", "--ti-color", "--ti-bd"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type ThemeIconEntry = FunctionEntry<typeof reference>;

const { olive, salmon } = testColours;

const icon = (props: Props = {}) => unbuilt("ThemeIcon", props, "i");

const namedSizes = { xs: "18px", sm: "22px", md: "28px", lg: "34px", xl: "44px" } as const;

const variants = [
  "default",
  "filled",
  "light",
  "outline",
  "transparent",
  "white",
  "gradient",
] as const;

const boxOf = (root: HTMLElement) =>
  ["width", "height"].map((property) => computed(root, property));

const paintOf = (root: HTMLElement) =>
  ["background-color", "color"].map((property) => computed(root, property));

const borderOf = (root: HTMLElement) =>
  ["width", "style", "color"].map((name) => computed(root, `border-top-${name}`));

const cornerOf = (root: HTMLElement) =>
  Math.round(Number.parseFloat(computed(root, "border-top-left-radius")) * 10) / 10;

export const themeIconSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ThemeIcon",
      reference,
      fixture: icon,
      statuses: { ...layoutStatuses, "static classes": "holds", variant: "Button 3" },
    }),
    ...rootPromises<typeof reference>("ThemeIcon", icon),
    {
      id: "ThemeIcon.layout.centre",
      says: "the root is a div that holds its children in its middle and stands in a line of text",
      about: "prop children",
      fixture: unbuilt("ThemeIcon", { size: 40 }, [unbuilt("Box", { w: 10, h: 10 })]),
      assert: ({ root }) => {
        expect(root.localName, "element").toBe("div");
        expect(computed(root, "display"), "display").toBe("inline-flex");
        const box = root.getBoundingClientRect();
        const child = root.firstElementChild?.getBoundingClientRect() ?? new DOMRect();
        expect(child.x - box.x, "from the left").toBeCloseTo(15, 1);
        expect(child.y - box.y, "from the top").toBeCloseTo(15, 1);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.size.scale",
      says: "each size from xs to xl gives the root its own width and height, and no size gives it md's",
      about: "prop size",
      fixture: icon(),
      assert: ({ root, update }) => {
        expect(boxOf(root), "no size").toEqual([namedSizes.md, namedSizes.md]);
        for (const [size, length] of Object.entries(namedSizes)) {
          update({ size });
          expect(boxOf(root), size).toEqual([length, length]);
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.size.theme-scale",
      says: "a theme's scale of 2 doubles each size from xs to xl, and the size of an icon that is given none",
      about: "prop size",
      fixture: { ...icon(), provider: { props: { theme: { scale: 2 } } } },
      assert: ({ root, update }) => {
        expect(boxOf(root), "no size").toEqual(["56px", "56px"]);
        for (const [size, length] of Object.entries(namedSizes)) {
          update({ size });
          const doubled = `${2 * Number.parseFloat(length)}px`;
          expect(boxOf(root), size).toEqual([doubled, doubled]);
        }
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.size.length",
      says: "a size of 40 or 2.5rem gives the root that width and height",
      about: "prop size",
      fixture: icon({ size: 40 }),
      assert: ({ root, update }) => {
        expect(boxOf(root), "a number of pixels").toEqual(["40px", "40px"]);
        update({ size: "2.5rem" });
        expect(boxOf(root), "a CSS length").toEqual(["40px", "40px"]);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.size.kept",
      says: "a narrow flex line and a wide child leave the root as wide as its size",
      about: "prop size",
      fixture: unbuilt("Group", { w: 20, wrap: "nowrap" }, [
        icon({ size: 40 }),
        unbuilt("Box", { w: 100, h: 10 }),
      ]),
      assert: ({ root }) => {
        expect(root.firstElementChild?.getBoundingClientRect().width, "width").toBeCloseTo(40, 1);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.size.variable",
      says: "--ti-size given through vars wins over size",
      about: "variable --ti-size",
      fixture: icon({ size: "xl", vars: () => ({ root: { "--ti-size": "20px" } }) }),
      assert: ({ root }) => {
        expect(boxOf(root), "the box").toEqual(["20px", "20px"]);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.radius.unset",
      says: "with no radius the corners grow with the size, and are 8px at md",
      about: "prop radius",
      fixture: icon(),
      assert: ({ root, update }) => {
        expect(cornerOf(root), "md").toBe(8);
        update({ size: 42 });
        expect(cornerOf(root), "42").toBe(12);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.radius.theme",
      says: "with no radius the theme's defaultRadius sets the corners",
      about: "prop radius",
      fixture: { ...icon(), provider: { props: { theme: { defaultRadius: "xs" } } } },
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-left-radius"), "the theme's").toBe(radiusLengths.xs);
        update({ radius: 5 });
        expect(computed(root, "border-top-left-radius"), "its own").toBe("5px");
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.radius.scale",
      says: "each radius from xs to xl gives the root that step of the radius scale, and 10 gives it 10 pixels, through --ti-radius",
      about: "variable --ti-radius",
      fixture: icon(),
      assert: ({ root, update }) => {
        for (const [radius, length] of [...Object.entries(radiusLengths), [10, "10px"] as const]) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), String(radius)).toBe(length);
          expect(computedAs("width", computed(root, "--ti-radius")), "the variable").toBe(length);
        }
      },
      status: "holds",
    },
    ...variants.map((variant): ThemeIconEntry => ({
      id: `ThemeIcon.variant.${variant}`,
      says: `variant="${variant}" writes data-variant="${variant}" on the root`,
      about: "prop variant",
      fixture: icon({ variant }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
      },
      status: "holds",
    })),
    {
      id: "ThemeIcon.color.unset",
      says: "with no color and no variant the root is painted as a filled one in the primary palette",
      about: "prop color",
      fixture: icon(),
      assert: ({ root, update }) => {
        const unset = paintOf(root);
        update({ variant: "filled", color: "primary" });
        expect(paintOf(root), "filled and primary").toEqual(unset);
        update({ color: "red" });
        expect(paintOf(root), "red").not.toEqual(unset);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.color.value",
      says: "color paints a filled root in a CSS colour or a palette's shade",
      about: "prop color",
      fixture: icon({ color: olive }),
      assert: ({ root, update }) => {
        expect(computed(root, "background-color"), "a CSS colour").toBe(olive);
        update({ color: "red.8" });
        const shade = computed(root, "background-color");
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
    ).map(([name, property]): ThemeIconEntry => ({
      id: `ThemeIcon.color.variable-${name}`,
      says: `--ti-${name} holds the ${property} of the root's color and variant, and vars gives another`,
      about: `variable --ti-${name}`,
      fixture: icon({ variant: "light", color: "red" }),
      assert: ({ root, update }) => {
        const own = computed(root, property);
        expect(computedAs(property, computed(root, `--ti-${name}`)), "its value").toBe(own);
        update({ vars: () => ({ root: { [`--ti-${name}`]: salmon } }) });
        expect(computed(root, property), "vars").toBe(salmon);
      },
      status: "holds",
    })),
    {
      id: "ThemeIcon.color.border",
      says: "--ti-bd is the whole border: an outline ThemeIcon has a solid border of its color inside its size, and vars gives another width, style and colour",
      about: "variable --ti-bd",
      fixture: icon({ variant: "outline", color: olive }),
      assert: ({ root, update }) => {
        expect(borderOf(root), "a variant and a color").toEqual(["1px", "solid", olive]);
        expect(root.offsetWidth, "its width").toBe(28);
        update({ vars: () => ({ root: { "--ti-bd": `3px dashed ${salmon}` } }) });
        expect(borderOf(root), "vars").toEqual(["3px", "dashed", salmon]);
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.gradient.image",
      says: 'variant="gradient" with gradient draws a linear gradient as its background image, and another variant draws none',
      about: "prop gradient",
      fixture: icon({ variant: "gradient", gradient: { from: "red", to: "blue", deg: 90 } }),
      assert: ({ root, update }) => {
        expect(computed(root, "background-image"), "the gradient").toMatch(
          /^linear-gradient\(90deg/,
        );
        update({ variant: "filled" });
        expect(computed(root, "background-image"), "a filled one").toBe("none");
      },
      status: "holds",
    },
    {
      id: "ThemeIcon.auto-contrast.default",
      says: "autoContrast is on unless false is given: the icon on yellow takes the colour autoContrast picks",
      about: "prop autoContrast",
      fixture: icon({ color: "yellow" }),
      assert: ({ root, update }) => {
        const unset = computed(root, "color");
        update({ autoContrast: false });
        expect(computed(root, "color"), "without autoContrast").not.toBe(unset);
        update({ autoContrast: true });
        expect(computed(root, "color"), "with autoContrast").toBe(unset);
      },
      status: "holds",
    },
  ],
};
