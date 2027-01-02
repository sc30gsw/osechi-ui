import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  elementRoot,
  paletteNames,
  radiusLengths,
  testColours,
  unbuilt,
  pixelsInRem,
  soon,
} from "#/spec/fixtures.ts";
import {
  type About,
  type ComponentPath,
  type Fixture,
  type FunctionEntry,
  linkRoot,
  type Props,
  type Reference,
  type Rendered,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

export const buttonReference = {
  props: [
    "component",
    "size",
    "color",
    "variant",
    "justify",
    "leftSection",
    "rightSection",
    "fullWidth",
    "radius",
    "gradient",
    "disabled",
    "data-disabled",
    "loading",
    "loaderProps",
    "autoContrast",
    "children",
  ],
  parts: ["root", "inner", "label", "loader", "section"],
  variables: [
    "--button-justify",
    "--button-height",
    "--button-padding-x",
    "--button-fz",
    "--button-radius",
    "--button-bg",
    "--button-hover",
    "--button-hover-color",
    "--button-color",
    "--button-bd",
  ],
  exports: ["Button", "Button.Group", "Button.GroupSection"],
} as const satisfies Reference;

export type ButtonEntry = FunctionEntry<typeof buttonReference>;

const builtVariants = [
  "default",
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
  "gradient",
] as const;

export function variableOf(root: HTMLElement, variable: string): string {
  return getComputedStyle(root).getPropertyValue(variable);
}

export const namedLengths = {
  xs: { narrow: ["36px", "12px", "14px"], wide: ["32px", "12px", "14px"] },
  sm: { narrow: ["40px", "16px", "14px"], wide: ["36px", "16px", "14px"] },
  md: { narrow: ["44px", "16px", "16px"], wide: ["40px", "16px", "16px"] },
  lg: { narrow: ["48px", "20px", "18px"], wide: ["44px", "20px", "18px"] },
  xl: { narrow: ["56px", "24px", "20px"], wide: ["52px", "24px", "20px"] },
} as const;

export const viewportWidths = { narrow: 767, wide: 768 } as const;
const viewports = ["narrow", "wide"] as const;

export const compactLengths = {
  "compact-xs": ["28px", "7px", "14px"],
  "compact-sm": ["32px", "8px", "14px"],
  "compact-md": ["36px", "10px", "16px"],
  "compact-lg": ["40px", "12px", "18px"],
  "compact-xl": ["48px", "14px", "20px"],
} as const;

export function lengthsOf(root: HTMLElement) {
  return ["height", "padding-left", "font-size"].map((property) => computed(root, property));
}

export async function followsTheNamedSizes({ root, update, atWidth }: Rendered): Promise<void> {
  for (const viewport of viewports) {
    const width = viewportWidths[viewport];
    await atWidth(width, () => {
      update({ size: undefined });
      expect(lengthsOf(root), `no size at ${width}px`).toEqual(namedLengths.sm[viewport]);
      for (const [size, lengths] of Object.entries(namedLengths)) {
        update({ size });
        expect(lengthsOf(root), `${size} at ${width}px`).toEqual(lengths[viewport]);
      }
    });
  }
}

type Family = "Button" | "IconButton";

function articleOf(name: string): "a" | "an" {
  return name.startsWith("I") ? "an" : "a";
}

type PaintedEntry = Omit<FunctionEntry, "about"> & {
  readonly about: "prop variant" | "every part";
};

type Painted = {
  readonly component: Family | `${Family}.GroupSection`;
  readonly unit: `${Family}.${string}`;
  readonly member: (props: Props) => Fixture;
};

function themeVariantEntries(
  { component, unit, member }: Painted,
  variable: `--${string}`,
  builtIn: (typeof builtVariants)[number],
): PaintedEntry[] {
  return [["theme-variant", "light"] as const, ["theme-built-in", builtIn] as const].map(
    ([name, variant]): PaintedEntry => ({
      id: `${unit}.${name}`,
      says: `a ${variant} variant a theme's defaults give ${articleOf(component)} ${component} sets ${variable}, as one given as a prop does`,
      about: "prop variant",
      fixture: {
        ...member({}),
        provider: {
          unbuilt: {
            theme: { components: { [component.replace(".", "")]: { defaultProps: { variant } } } },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
        expect(variableOf(root, variable), variable).not.toBe("");
      },
      status: "holds",
    }),
  );
}

function borderOf(root: HTMLElement) {
  return ["width", "style", "color"].map((name) => computed(root, `border-top-${name}`));
}

function borderEntry({ component, unit, member }: Painted, variable: `--${string}`): PaintedEntry {
  return {
    id: `${unit}.border`,
    says: `${variable} is the whole border of ${articleOf(component)} ${component}: an outline one has a solid border of its color, and vars gives another width, style and colour`,
    about: "every part",
    fixture: member({ variant: "outline", color: testColours.olive }),
    assert: ({ root, update }) => {
      expect(borderOf(root), "a variant and a color").toEqual(["1px", "solid", testColours.olive]);
      update({ vars: () => ({ root: { [variable]: `3px dashed ${testColours.salmon}` } }) });
      expect(borderOf(root), "vars").toEqual(["3px", "dashed", testColours.salmon]);
    },
    status: "holds",
  };
}

function memberPromises<R extends Reference>(
  component: ComponentPath,
  member: (props: Props) => Fixture,
  variable: `--${string}`,
  variant: "holds" | "Button 3",
): FunctionEntry<R>[] {
  const shared = {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant,
    size: "holds",
    vars: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    "static classes": "holds",
    "static varsResolver": "Button 3",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  } as const;
  return [
    ...sharedSuite({
      component,
      reference: {
        props: [],
        parts: ["root"],
        variables: [variable],
        exports: [],
        polymorphic: false,
      },
      fixture: member,
      statuses: shared,
    }),
    ...rootPromises(component, member),
  ].map((entry) => ({ ...entry, about: "every part", says: `${component}: ${entry.says}` }));
}

function joinedCorners(kids: readonly Element[]) {
  return kids.map((kid) =>
    [
      "border-top-left-radius",
      "border-top-right-radius",
      "border-bottom-right-radius",
      "border-bottom-left-radius",
    ]
      .map((corner) => (computed(kid, corner) === "0px" ? "0" : "r"))
      .join(""),
  );
}

type Grouped<R extends Reference> = {
  readonly family: Family;
  readonly about: { readonly group: About<R>; readonly section: About<R> };
  readonly borderVariable: "--button-border-width" | "--ai-border-width";
  readonly furtherSizes: Readonly<Record<string, readonly string[]>>;
  readonly furtherSizesAre: string;
};

export function groupEntriesOf<R extends Reference>({
  family,
  about,
  borderVariable,
  furtherSizes,
  furtherSizesAre,
}: Grouped<R>): FunctionEntry<R>[] {
  const a = articleOf(family);
  const item = (props: Props, label: string) => unbuilt(family, props, label);
  const bareGroup = (props: Props): Fixture =>
    unbuilt(`${family}.Group`, props, [item({}, "One"), item({}, "Two")]);
  const group = (props: Props = {}) => bareGroup({ "aria-label": "Actions", ...props });
  const groupSection = (props: Props): Fixture =>
    unbuilt(`${family}.GroupSection`, props, "Section");
  const paintedSection: Painted = {
    component: `${family}.GroupSection`,
    unit: `${family}.group-section`,
    member: groupSection,
  };
  return [
    ...memberPromises<R>(`${family}.Group`, bareGroup, borderVariable, "holds"),
    ...memberPromises<R>(`${family}.GroupSection`, groupSection, "--section-radius", "Button 3"),
    {
      id: `${family}.group.root-children`,
      says: `${a} ${family}.Group renders its children in order inside its root`,
      about: about.group,
      fixture: group(),
      assert: ({ root }) => {
        expect(
          [...root.children].map((child) => child.textContent),
          "children",
        ).toEqual(["One", "Two"]);
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.root-children`,
      says: `${a} ${family}.GroupSection renders its children inside its root`,
      about: about.section,
      fixture: groupSection({}),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe("Section");
      },
      status: "holds",
    },
    ...themeVariantEntries(paintedSection, "--section-bg", "default"),
    borderEntry(paintedSection, "--section-bd"),
    {
      id: `${family}.group.seam`,
      says: `the borders two neighbours in ${a} ${family}.Group share are as wide as its borderWidth, whatever border --section-bd gives, and the outer ones are its own`,
      about: about.group,
      fixture: unbuilt(`${family}.Group`, { borderWidth: 2 }, [
        item({}, "One"),
        unbuilt(
          `${family}.GroupSection`,
          { styles: { root: { "--section-bd": `6px solid ${testColours.salmon}` } } },
          "Two",
        ),
        item({}, "Three"),
      ]),
      assert: ({ root, update }) => {
        const widths = () => {
          const section = root.children[1] as HTMLElement;
          return ["top", "right", "bottom", "left"].map((side) =>
            computed(section, `border-${side}-width`),
          );
        };
        expect(widths(), "a row").toEqual(["6px", "2px", "6px", "2px"]);
        update({ orientation: "vertical" });
        expect(widths(), "a column").toEqual(["2px", "6px", "2px", "6px"]);
      },
      status: "holds",
    },
    {
      id: `${family}.group.corners`,
      says: `${a} ${family}.Group keeps the corners at its ends and squares the ones between its buttons, along a row or a column`,
      about: about.group,
      fixture: unbuilt(`${family}.Group`, {}, [
        item({}, "One"),
        unbuilt(`${family}.GroupSection`, {}, "Two"),
        item({}, "Three"),
      ]),
      assert: ({ root, update }) => {
        const kids = [...root.children];
        expect(joinedCorners(kids), "a row").toEqual(["r00r", "0000", "0rr0"]);
        update({ orientation: "vertical" });
        expect(joinedCorners(kids), "a column").toEqual(["rr00", "0000", "00rr"]);
      },
      status: "holds",
    },
    {
      id: `${family}.group.overlap`,
      says: `neighbours in ${a} ${family}.Group share one border, borderWidth being the width of each button's border`,
      about: about.group,
      fixture: group({ borderWidth: 3 }),
      assert: ({ root, update }) => {
        const overlap = (after: "right" | "bottom", before: "left" | "top") => {
          const [first, second] = [...root.children].map((kid) => kid.getBoundingClientRect());
          return (first?.[after] ?? 0) - (second?.[before] ?? 0);
        };
        expect(
          [...root.children].map((kid) => computed(kid, "border-left-width")),
          "each button's border",
        ).toEqual(["3px", "3px"]);
        expect(overlap("right", "left"), "the shared border").toBeCloseTo(3, 1);
        update({ orientation: "vertical" });
        expect(overlap("bottom", "top"), "the shared border of a column").toBeCloseTo(3, 1);
      },
      status: "holds",
    },
    {
      id: `${family}.group.separator`,
      says: `a thin line of half the height and of borderWidth's width parts two neighbours in ${a} ${family}.Group, and of half the width in a column`,
      about: about.group,
      fixture: group({ borderWidth: 3 }),
      assert: ({ root, update }) => {
        const share = (inner: string, outer: string) =>
          Math.round((parseFloat(inner) / parseFloat(outer)) * 10) / 10;
        const [first, second] = [...root.children] as HTMLElement[];
        if (first === undefined || second === undefined) throw new Error("two buttons");
        const line = () => getComputedStyle(second, "::before");
        expect(getComputedStyle(first, "::before").content, "before the first").toBe("none");
        expect([line().width, line().left, line().opacity], "a row").toEqual([
          "3px",
          "-3px",
          "0.15",
        ]);
        expect(share(line().height, String(second.clientHeight)), "its height").toBe(0.5);
        update({ orientation: "vertical" });
        expect([line().height, line().top], "a column").toEqual(["3px", "-3px"]);
        expect(share(line().width, String(second.clientWidth)), "its width").toBe(0.5);
      },
      status: "holds",
    },
    {
      id: `${family}.group.unstyled`,
      says: `unstyled drops the row and the joined borders of ${a} ${family}.Group and keeps its role, data-orientation and children`,
      about: about.group,
      fixture: group({ unstyled: true }),
      assert: ({ root, update }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(joinedCorners([...root.children]), "corners").toEqual(["rrrr", "rrrr"]);
        expect(root.getAttribute("role"), "role").toBe("group");
        expect(root.getAttribute("data-orientation"), "data-orientation").toBe("horizontal");
        update({ unstyled: false });
        expect(computed(root, "display"), "unstyled={false}").toBe("inline-flex");
      },
      status: "holds",
    },
    {
      id: `${family}.group.role`,
      says: `a role given to ${a} ${family}.Group replaces group`,
      about: about.group,
      fixture: unbuilt(`${family}.Group`, { role: "toolbar" }, [item({}, "One")]),
      assert: ({ root }) => {
        expect(root.getAttribute("role"), "role").toBe("toolbar");
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.size-scale`,
      says: `${a} ${family}.GroupSection has the height, padding and font size of ${a} ${family} of its size, for every size and ${furtherSizesAre}, and sm's with none`,
      about: about.section,
      fixture: groupSection({}),
      assert: async (rendered) => {
        const { root, update, atWidth } = rendered;
        await followsTheNamedSizes(rendered);
        await atWidth(viewportWidths.wide, () => {
          for (const [size, lengths] of Object.entries(furtherSizes)) {
            update({ size });
            expect(root.getAttribute("data-size"), "data-size").toBe(size);
            expect(lengthsOf(root), size).toEqual(lengths);
          }
        });
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.outer-height`,
      says: `${a} ${family}.GroupSection is as high as the ${family} beside it, its border counted`,
      about: about.section,
      fixture: unbuilt(`${family}.Group`, {}, [
        item({ size: "lg" }, "One"),
        unbuilt(`${family}.GroupSection`, { size: "lg" }, "Two"),
      ]),
      assert: ({ root }) => {
        const [first, second] = [...root.children].map((kid) => kid.getBoundingClientRect().height);
        expect(second, "the section's height").toBe(first);
      },
      status: "holds",
    },
    ...(["bg", "color", "bd"] as const).map((name): FunctionEntry<R> => ({
      id: `${family}.group-section.variable-${name}`,
      says: `variant="filled" color="red" sets --section-${name} on ${a} ${family}.GroupSection, ${name === "color" ? "and" : "but"} with neither it is ${name === "color" ? "set too" : "unset"}`,
      about: about.section,
      fixture: groupSection({ variant: "filled", color: "red" }),
      assert: ({ root, update }) => {
        expect(variableOf(root, `--section-${name}`), "a variant and a color").not.toBe("");
        update({ variant: undefined, color: undefined });
        expect(variableOf(root, `--section-${name}`) === "", "unset with neither").toBe(
          name !== "color",
        );
      },
      status: "holds",
    })),
    {
      id: `${family}.group-section.variants`,
      says: 'each variant writes its name in data-variant, and "gradient" draws the gradient it is given',
      about: about.section,
      fixture: groupSection({ gradient: { from: "red", to: "blue", deg: 90 } }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-variant"), "no variant").toBe("default");
        for (const variant of builtVariants) {
          update({ variant });
          expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
          expect(
            computed(root, "background-image").startsWith("linear-gradient"),
            `${variant} draws a gradient`,
          ).toBe(variant === "gradient");
        }
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.colors`,
      says: `every palette name paints a filled ${family}.GroupSection in a colour of its own`,
      about: about.section,
      fixture: groupSection({ variant: "filled" }),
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
      id: `${family}.group-section.auto-contrast`,
      says: `autoContrast={false} makes a filled yellow ${family}.GroupSection's text the theme's white, and true the text with contrast`,
      about: about.section,
      fixture: groupSection({ variant: "filled", color: "yellow", autoContrast: false }),
      assert: ({ root, update }) => {
        const white = computed(root, "color");
        update({ autoContrast: true });
        expect(computed(root, "color"), "the text with autoContrast").not.toBe(white);
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.radius-scale`,
      says: `each radius from xs to xl gives ${a} ${family}.GroupSection that step of the radius scale, and with none it has the default radius`,
      about: about.section,
      fixture: groupSection({}),
      assert: ({ root, update }) => {
        expect(variableOf(root, "--section-radius"), "--section-radius is unset").toBe("");
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), radius).toBe(length);
        }
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.unstyled`,
      says: `unstyled drops the look of ${a} ${family}.GroupSection and keeps its size's variables, stable class and children`,
      about: about.section,
      fixture: groupSection({ unstyled: true }),
      assert: async ({ root, update, atWidth }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(computed(root, "border-top-width"), "border").toBe("0px");
        await atWidth(viewportWidths.wide, () => {
          for (const [size, lengths] of Object.entries(furtherSizes)) {
            update({ size });
            expect(
              ["height", "padding-x", "fz"].map((name) =>
                computedAs("width", variableOf(root, `--section-${name}`)),
              ),
              size,
            ).toEqual(lengths);
          }
        });
      },
      status: "holds",
    },
    {
      id: `${family}.group.static`,
      says: `${family}.Group and ${family}.GroupSection are static members of ${family}`,
      about: about.group,
      fixture: item({}, "One"),
      assert: ({ exports }) => {
        const holder = Object(Reflect.get(exports, family));
        expect(typeof Reflect.get(holder, "Group"), "Group").toBe("function");
        expect(typeof Reflect.get(holder, "GroupSection"), "GroupSection").toBe("function");
      },
      status: "holds",
    },
    {
      id: `${family}.group.root`,
      says: `${family}.Group renders role="group" with data-orientation="horizontal" by default`,
      about: about.group,
      fixture: group(),
      assert: ({ root }) => {
        expect(root.getAttribute("role"), "role").toBe("group");
        expect(root.getAttribute("data-orientation"), "data-orientation").toBe("horizontal");
      },
      status: "holds",
    },
    {
      id: `${family}.group.vertical`,
      says: `${family}.Group orientation="vertical" writes data-orientation="vertical"`,
      about: about.group,
      fixture: group({ orientation: "vertical" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-orientation"), "data-orientation").toBe("vertical");
      },
      status: "holds",
    },
    {
      id: `${family}.group.border-width`,
      says: `${family}.Group borderWidth=2 sets ${borderVariable}`,
      about: about.group,
      fixture: group({ borderWidth: 2 }),
      assert: ({ root }) => {
        expect(variableOf(root, borderVariable), borderVariable).toBe(pixelsInRem(2));
      },
      status: "holds",
    },
    {
      id: `${family}.group-section.size-variables`,
      says: `${family}.GroupSection size="md" sets --section-height`,
      about: about.section,
      fixture: unbuilt(`${family}.GroupSection`, { size: "md" }, "Section"),
      assert: ({ root }) => {
        expect(variableOf(root, "--section-height"), "--section-height").not.toBe("");
      },
      status: "holds",
    },
    {
      id: `${family}.group.axe`,
      says: `axe finds no violation in ${a} ${family}.Group of two named buttons`,
      about: about.group,
      fixture: group(),
      assert: async ({ axe }) => {
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
  ];
}

const colourNames = ["bg", "hover", "color", "bd", "hover-color"] as const;

type Leaf<R extends Reference> = {
  readonly family: Family;
  readonly about: About<R>;
  readonly prefix: "--button-" | "--ai-";
  readonly aboutVariable: (name: (typeof colourNames)[number] | "radius") => About<R>;
  readonly member: (props: Props) => Fixture;
};

function centreOf(element: Element): readonly [number, number] {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
}

export function leafEntriesOf<R extends Reference>({
  family,
  about,
  prefix,
  aboutVariable,
  member,
}: Leaf<R>): FunctionEntry<R>[] {
  const a = articleOf(family);
  const radius = `${prefix}radius` as const;
  const painted = { component: family, unit: `${family}.color`, member } as const;
  return [
    ...builtVariants.map((variant): FunctionEntry<R> => ({
      id: `${family}.variant.${variant}`,
      says: `variant="${variant}" writes data-variant="${variant}" on the root`,
      about: "prop variant",
      fixture: member({ variant }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
      },
      status: "holds",
    })),
    ...colourNames.map((name): FunctionEntry<R> => ({
      id: `${family}.color.variable-${name}`,
      says: `variant="filled" color="red" sets ${prefix}${name}, the colour variable of that name`,
      about: aboutVariable(name),
      fixture: member({ variant: "filled", color: "red" }),
      assert: ({ root }) => {
        expect(variableOf(root, `${prefix}${name}`), name).not.toBe("");
      },
      status: "holds",
    })),
    {
      id: `${family}.color.unset`,
      says: `with no color and no variant, ${prefix}color is set and ${prefix}bg, ${prefix}hover and ${prefix}bd are unset`,
      about: "prop color",
      fixture: member({}),
      assert: ({ root }) => {
        expect(variableOf(root, `${prefix}color`), "the colour is set").not.toBe("");
        for (const variable of [`${prefix}bg`, `${prefix}hover`, `${prefix}bd`]) {
          expect(variableOf(root, variable), `${variable} is unset`).toBe("");
        }
      },
      status: "holds",
    },
    {
      id: `${family}.color.palettes`,
      says: "every palette name paints a filled root in a colour of its own, and no color paints it in the primary colour, blue",
      about: "prop color",
      fixture: member({ variant: "filled", ...still }),
      assert: ({ root, update }) => {
        const unset = computed(root, "background-color");
        const painted = paletteNames.map((color) => {
          update({ color });
          return [color, computed(root, "background-color")] as const;
        });
        expect(new Set(painted.map(([, colour]) => colour)).size, "colours").toBe(
          paletteNames.length,
        );
        expect(Object.fromEntries(painted)["blue"], "the primary colour").toBe(unset);
      },
      status: "holds",
    },
    {
      id: `${family}.color.value`,
      says: "color paints a filled root in a CSS colour or a palette's shade",
      about: "prop color",
      fixture: member({ variant: "filled", color: testColours.olive, ...still }),
      assert: ({ root, update }) => {
        expect(computed(root, "background-color"), "a CSS colour").toBe(testColours.olive);
        update({ color: "red.8" });
        const shade = computed(root, "background-color");
        expect(shade, "a shade").not.toBe(testColours.olive);
        update({ color: "red" });
        expect(computed(root, "background-color"), "the palette's own").not.toBe(shade);
      },
      status: "holds",
    },
    ...themeVariantEntries(painted, `${prefix}bg`, "filled"),
    borderEntry(painted, `${prefix}bd`),
    {
      id: `${family}.gradient.image`,
      says: 'variant="gradient" with gradient draws a linear gradient as its background image',
      about: "prop gradient",
      fixture: member({ variant: "gradient", gradient: { from: "red", to: "blue", deg: 90 } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).backgroundImage, "background image").toMatch(
          /^linear-gradient/,
        );
      },
      status: "holds",
    },
    {
      id: `${family}.auto-contrast.default`,
      says: `autoContrast is on unless false is given: a filled yellow ${family}'s text is the one autoContrast picks`,
      about: "prop autoContrast",
      fixture: member({ color: "yellow" }),
      assert: ({ root, update }) => {
        const unset = getComputedStyle(root).color;
        update({ autoContrast: false });
        expect(getComputedStyle(root).color, "the text without autoContrast").not.toBe(unset);
        update({ autoContrast: true });
        expect(getComputedStyle(root).color, "the text with autoContrast").toBe(unset);
      },
      status: "holds",
    },
    {
      id: `${family}.radius.scale`,
      says: "each radius from xs to xl gives the root that step of the radius scale, and 10 gives it 10 pixels",
      about: "prop radius",
      fixture: member({}),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), radius).toBe(length);
        }
        update({ radius: 10 });
        expect(computed(root, "border-top-left-radius"), "10").toBe("10px");
      },
      status: "holds",
    },
    {
      id: `${family}.radius.variable`,
      says: `radius="lg" sets ${prefix}radius on the root, to a radius the default does not give it`,
      about: aboutVariable("radius"),
      fixture: member({ radius: "lg" }),
      assert: ({ root, update }) => {
        const given = variableOf(root, radius);
        expect(given, "the radius variable is set").not.toBe("");
        update({ radius: undefined });
        expect(variableOf(root, radius), "the radius variable follows the radius").not.toBe(given);
      },
      status: "holds",
    },
    {
      id: `${family}.radius.unset`,
      says: `with no radius, ${prefix}radius is unset, so the root takes the theme's default radius`,
      about: aboutVariable("radius"),
      fixture: member({}),
      assert: ({ root }) => {
        expect(variableOf(root, radius), "the radius variable is unset").toBe("");
      },
      status: "holds",
    },
    {
      id: `${family}.component.default`,
      says: "with no component the root is a native button",
      about: "prop component",
      fixture: member({}),
      assert: ({ root }) => {
        expect(root.localName, "the root").toBe("button");
      },
      status: "holds",
    },
    {
      id: `${family}.type.default`,
      says: 'with no component the root has type="button"',
      about: "prop component",
      fixture: member({}),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type").toBe("button");
      },
      status: "holds",
    },
    {
      id: `${family}.type.given`,
      says: 'type="submit" replaces the default type, and a type of undefined leaves it',
      about: "prop component",
      fixture: member({ type: "submit" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("type"), "type").toBe("submit");
        update({ type: undefined });
        expect(root.getAttribute("type"), "type of undefined").toBe("button");
      },
      status: "holds",
    },
    {
      id: `${family}.render-root.type`,
      says: 'a button that renderRoot returns with the props it is given has type="button", as with no renderRoot',
      about: "prop component",
      fixture: member({ renderRoot: elementRoot("button") }),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type under renderRoot").toBe("button");
      },
      status: "holds",
    },
    {
      id: `${family}.component.function`,
      says: `component given a function renders what it returns, given the attributes and class ${family} puts on its root, and no type`,
      about: "prop component",
      fixture: member({ component: elementRoot("article"), "data-given": "given" }),
      assert: ({ root, classOf }) => {
        expect(root.localName, "the root").toBe("article");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("type"), "type").toBe(false);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    (() => {
      let calls = 0;
      return {
        id: `${family}.disabled.link`,
        says: `a disabled ${family} on a link or an element renderRoot returns has data-disabled, calls no onClick and does not follow the link`,
        about: "prop disabled",
        fixture: member({
          renderRoot: linkRoot,
          disabled: true,
          onClick: () => (calls += 1),
        }),
        assert: ({ root }) => {
          calls = 0;
          const event = new MouseEvent("click", { bubbles: true, cancelable: true });
          root.dispatchEvent(event);
          expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
          expect(event.defaultPrevented, "the link is not followed").toBe(true);
          expect(calls, "onClick").toBe(0);
        },
        status: "holds",
      } satisfies FunctionEntry<R>;
    })(),
    (() => {
      const calls: string[] = [];
      return {
        id: `${family}.events.handlers`,
        says: "onFocus, onClick and onBlur are each called once as the root takes focus, is clicked and loses focus",
        about: "part root",
        fixture: member({
          onFocus: () => calls.push("focus"),
          onClick: () => calls.push("click"),
          onBlur: () => calls.push("blur"),
        }),
        assert: ({ root }) => {
          calls.length = 0;
          root.focus();
          root.click();
          root.blur();
          expect(calls, "calls").toEqual(["focus", "click", "blur"]);
        },
        status: "holds",
      } satisfies FunctionEntry<R>;
    })(),
    {
      id: `${family}.component.element`,
      says: 'as component="a" the root is a link and carries no type',
      about: "prop component",
      fixture: member({ component: "a" }),
      assert: ({ root }) => {
        expect(root.localName, "the root").toBe("a");
        expect(root.hasAttribute("type"), "type of a link").toBe(false);
      },
      status: "holds",
    },
    {
      id: `${family}.variant.unset`,
      says: 'with no variant the root has data-variant="filled"',
      about: "prop variant",
      fixture: member({}),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "data-variant").toBe("filled");
      },
      status: "holds",
    },
    {
      id: `${family}.disabled.attribute`,
      says: "disabled sets the disabled attribute, and false removes it",
      about: "prop disabled",
      fixture: member({ disabled: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        update({ disabled: false });
        expect(root.hasAttribute("disabled"), "disabled after false").toBe(false);
      },
      status: "holds",
    },
    {
      id: `${family}.disabled.data`,
      says: "disabled writes data-disabled, and false removes it",
      about: "prop disabled",
      fixture: member({ disabled: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        update({ disabled: false });
        expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
      },
      status: "holds",
    },
    {
      id: `${family}.data-disabled.data`,
      says: "data-disabled writes data-disabled and no disabled attribute, and false removes it",
      about: "prop data-disabled",
      fixture: member({ "data-disabled": true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
        update({ "data-disabled": false });
        expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
      },
      status: "holds",
    },
    {
      id: `${family}.data-disabled.value`,
      says: "data-disabled keeps the string it is given, and attributes.root gives it when the prop is left out, a prop of false winning over it",
      about: "prop data-disabled",
      fixture: member({ attributes: { root: { "data-disabled": "true" } } }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-disabled"), "from attributes").toBe("true");
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
        update({ "data-disabled": false });
        expect(root.hasAttribute("data-disabled"), "false over attributes").toBe(false);
        update({ "data-disabled": "soon", attributes: undefined });
        expect(root.getAttribute("data-disabled"), "a string").toBe("soon");
      },
      status: "holds",
    },
    {
      id: `${family}.data-disabled.beside-disabled`,
      says: "data-disabled={false} leaves the data-disabled that disabled writes",
      about: "prop data-disabled",
      fixture: member({ disabled: true, "data-disabled": false }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      },
      status: "holds",
    },
    {
      id: `${family}.loading.loader`,
      says: `a loading ${family} renders the loader part, hidden from assistive technology`,
      about: "part loader",
      fixture: member({ loading: true }),
      assert: ({ at }) => {
        expect(at({ part: "loader" }).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      },
      status: "holds",
    },
    {
      id: `${family}.loading.centre`,
      says: `the loader of a loading ${family} stands in its centre, for each named size`,
      about: "part loader",
      fixture: member({ loading: true }),
      assert: ({ root, at, update }) => {
        for (const size of Object.keys(namedLengths)) {
          update({ size });
          const [x, y] = centreOf(at({ of: "Loader", part: "root" }));
          const [rootX, rootY] = centreOf(root);
          expect(Math.abs(x - rootX), `${size}, across`).toBeLessThan(0.5);
          expect(Math.abs(y - rootY), `${size}, down`).toBeLessThan(0.5);
        }
      },
      status: "holds",
    },
    {
      id: `${family}.loading.aria`,
      says: `a loading ${family} has aria-disabled="true" and aria-busy="true"`,
      about: "prop loading",
      fixture: member({ loading: true }),
      assert: ({ root }) => {
        expect(root.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        expect(root.getAttribute("aria-busy"), "aria-busy").toBe("true");
      },
      status: "holds",
    },
    {
      id: `${family}.loading.loader-props`,
      says: "loaderProps reach the loader",
      about: "prop loaderProps",
      fixture: member({ loading: true, loaderProps: { "data-test-loader": "" } }),
      assert: ({ container }) => {
        expect(container.querySelector("[data-test-loader]"), "the loader").not.toBeNull();
      },
      status: "holds",
    },
    {
      id: `${family}.accessibility.axe`,
      says: `axe finds no violation in ${a} ${family} named by aria-label`,
      about,
      fixture: { ...member({ "aria-label": "test" }), children: [] },
      assert: async ({ axe }) => {
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
  ];
}

type Handed = {
  readonly beside?: Props;
  readonly given: unknown;
  readonly read: (root: HTMLElement) => unknown;
};

const sectionsOf = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-position]")].map(({ textContent }) => textContent);

const handedToTheButton = {
  autoContrast: {
    beside: { color: "yellow" },
    given: false,
    read: (root) => computed(root, "color"),
  },
  color: { given: "green", read: (root) => computed(root, "background-color") },
  fullWidth: { given: true, read: (root) => computed(root, "display") },
  gradient: {
    beside: { variant: "gradient" },
    given: { from: "red", to: "orange" },
    read: (root) => computed(root, "background-image"),
  },
  justify: {
    given: "space-between",
    read: (root) => root.firstElementChild && computed(root.firstElementChild, "justify-content"),
  },
  leftSection: { given: "left", read: sectionsOf },
  radius: { given: 0, read: (root) => computed(root, "border-top-left-radius") },
  rightSection: { given: "right", read: sectionsOf },
  size: { given: "lg", read: (root) => computed(root, "height") },
  variant: { given: "light", read: (root) => computed(root, "background-color") },
} as const satisfies Readonly<Record<string, Handed>>;

type HandedProp = keyof typeof handedToTheButton;

export function handedOnEntriesOf<R extends Reference>({
  component,
  member,
  props = Object.keys(handedToTheButton) as HandedProp[],
}: {
  readonly component: string;
  readonly member: (props: Props) => Fixture;
  readonly props?: readonly HandedProp[];
}): FunctionEntry<R>[] {
  return [
    ...props.map((prop) => {
      const { beside = {}, given, read }: Handed = handedToTheButton[prop];
      return {
        id: `${component}.${prop}.handed-on`,
        says: `${prop} changes the button, and without it the button is as before`,
        about: `prop ${prop}`,
        fixture: member(beside),
        assert: async ({ root, update }: Rendered) => {
          const before = read(root);
          update({ [prop]: given });
          await soon(() => expect(read(root)).not.toEqual(before));
          update({ [prop]: undefined });
          await soon(() => expect(read(root)).toEqual(before));
        },
        status: "holds",
      };
    }),
    {
      id: `${component}.onClick.not-taken`,
      says: "onClick is not taken, so a click runs nothing but the action of the button",
      about: "prop onClick",
      fixture: member({}),
      assert: ({ root, update }: Rendered) => {
        let clicks = 0;
        update({ onClick: () => (clicks += 1) });
        root.click();
        expect(clicks).toBe(0);
      },
      status: "holds",
    },
  ] as FunctionEntry<R>[];
}
