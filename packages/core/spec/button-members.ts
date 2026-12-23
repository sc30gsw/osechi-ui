import { expect } from "vite-plus/test";
import {
  button,
  computed,
  computedAs,
  fixture,
  group,
  paletteNames,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  ComponentPath,
  Fixture,
  FunctionEntry,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";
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

export const builtVariants = [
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

type Painted = {
  readonly component: "Button" | "Button.GroupSection";
  readonly unit: `Button.${string}`;
  readonly member: (props: Props) => Fixture;
};

export function themeVariantEntries(
  { component, unit, member }: Painted,
  variable: `--${string}`,
  builtIn: (typeof builtVariants)[number],
): ButtonEntry[] {
  return [["theme-variant", "light"] as const, ["theme-built-in", builtIn] as const].map(
    ([name, variant]): ButtonEntry => ({
      id: `${unit}.${name}`,
      says: `a ${variant} variant a theme's defaults give a ${component} sets ${variable}, as one given as a prop does`,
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

export function borderEntry(
  { component, unit, member }: Painted,
  variable: `--${string}`,
): ButtonEntry {
  return {
    id: `${unit}.border`,
    says: `${variable} is the whole border of a ${component}: an outline one has a solid border of its color, and vars gives another width, style and colour`,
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

const bareGroup = (props: Props): Fixture =>
  unbuilt("Button.Group", props, [button({}, "One"), button({}, "Two")]);
const groupSection = (props: Props): Fixture => unbuilt("Button.GroupSection", props, "Section");
const paintedSection: Painted = {
  component: "Button.GroupSection",
  unit: "Button.group-section",
  member: groupSection,
};

function memberPromises(
  component: ComponentPath,
  member: (props: Props) => Fixture,
  variable: `--${string}`,
  variant: "holds" | "Button 3",
): ButtonEntry[] {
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

export const groupEntries: readonly ButtonEntry[] = [
  ...memberPromises("Button.Group", bareGroup, "--button-border-width", "holds"),
  ...memberPromises("Button.GroupSection", groupSection, "--section-radius", "Button 3"),
  {
    id: "Button.group.root-children",
    says: "a Button.Group renders its children in order inside its root",
    about: "export Button.Group",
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
    id: "Button.group-section.root-children",
    says: "a Button.GroupSection renders its children inside its root",
    about: "export Button.GroupSection",
    fixture: groupSection({}),
    assert: ({ root }) => {
      expect(root.textContent, "children").toBe("Section");
    },
    status: "holds",
  },
  ...themeVariantEntries(paintedSection, "--section-bg", "default"),
  borderEntry(paintedSection, "--section-bd"),
  {
    id: "Button.group.seam",
    says: "the borders two neighbours in a Button.Group share are as wide as its borderWidth, whatever border --section-bd gives, and the outer ones are its own",
    about: "export Button.Group",
    fixture: unbuilt("Button.Group", { borderWidth: 2 }, [
      button({}, "One"),
      fixture(
        "Button.GroupSection",
        { styles: { root: { "--section-bd": `6px solid ${testColours.salmon}` } } },
        "Two",
      ),
      button({}, "Three"),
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
    id: "Button.group.corners",
    says: "a Button.Group keeps the corners at its ends and squares the ones between its buttons, along a row or a column",
    about: "export Button.Group",
    fixture: unbuilt("Button.Group", {}, [
      button({}, "One"),
      fixture("Button.GroupSection", {}, "Two"),
      button({}, "Three"),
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
    id: "Button.group.overlap",
    says: "neighbours in a Button.Group share one border, borderWidth being the width of each button's border",
    about: "export Button.Group",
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
    id: "Button.group.unstyled",
    says: "unstyled drops the row and the joined borders of a Button.Group and keeps its role, data-orientation and children",
    about: "export Button.Group",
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
    id: "Button.group.role",
    says: "a role given to a Button.Group replaces group",
    about: "export Button.Group",
    fixture: unbuilt("Button.Group", { role: "toolbar" }, [button({}, "One")]),
    assert: ({ root }) => {
      expect(root.getAttribute("role"), "role").toBe("toolbar");
    },
    status: "holds",
  },
  {
    id: "Button.group-section.size-scale",
    says: "a Button.GroupSection has the height, padding and font size of a Button of its size, for every size and compact size, and sm's with none",
    about: "export Button.GroupSection",
    fixture: groupSection({}),
    assert: async (rendered) => {
      const { root, update } = rendered;
      await followsTheNamedSizes(rendered);
      for (const [size, lengths] of Object.entries(compactLengths)) {
        update({ size });
        expect(root.getAttribute("data-size"), "data-size").toBe(size);
        expect(lengthsOf(root), size).toEqual(lengths);
      }
    },
    status: "holds",
  },
  {
    id: "Button.group-section.outer-height",
    says: "a Button.GroupSection is as high as the Button beside it, its border counted",
    about: "export Button.GroupSection",
    fixture: unbuilt("Button.Group", {}, [
      button({ size: "lg" }, "One"),
      fixture("Button.GroupSection", { size: "lg" }, "Two"),
    ]),
    assert: ({ root }) => {
      const [first, second] = [...root.children].map((kid) => kid.getBoundingClientRect().height);
      expect(second, "the section's height").toBe(first);
    },
    status: "holds",
  },
  ...(["bg", "color", "bd"] as const).map((name): ButtonEntry => ({
    id: `Button.group-section.variable-${name}`,
    says: `variant="filled" color="red" sets --section-${name} on a Button.GroupSection, ${name === "color" ? "and" : "but"} with neither it is ${name === "color" ? "set too" : "unset"}`,
    about: "export Button.GroupSection",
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
    id: "Button.group-section.variants",
    says: 'each variant writes its name in data-variant, and "gradient" draws the gradient it is given',
    about: "export Button.GroupSection",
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
    id: "Button.group-section.colors",
    says: "every palette name paints a filled Button.GroupSection in a colour of its own",
    about: "export Button.GroupSection",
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
    id: "Button.group-section.auto-contrast",
    says: "autoContrast={false} makes a filled yellow Button.GroupSection's text the theme's white, and true the text with contrast",
    about: "export Button.GroupSection",
    fixture: groupSection({ variant: "filled", color: "yellow", autoContrast: false }),
    assert: ({ root, update }) => {
      const white = computed(root, "color");
      update({ autoContrast: true });
      expect(computed(root, "color"), "the text with autoContrast").not.toBe(white);
    },
    status: "holds",
  },
  {
    id: "Button.group-section.radius-scale",
    says: "each radius from xs to xl gives a Button.GroupSection that step of the radius scale, and with none it has the default radius",
    about: "export Button.GroupSection",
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
    id: "Button.group-section.unstyled",
    says: "unstyled drops the look of a Button.GroupSection and keeps its size's variables, stable class and children",
    about: "export Button.GroupSection",
    fixture: groupSection({ unstyled: true, size: "compact-lg" }),
    assert: ({ root }) => {
      expect(computed(root, "display"), "display").toBe("block");
      expect(computed(root, "border-top-width"), "border").toBe("0px");
      expect(
        ["height", "padding-x", "fz"].map((name) =>
          computedAs("width", variableOf(root, `--section-${name}`)),
        ),
        "variables",
      ).toEqual(compactLengths["compact-lg"]);
    },
    status: "holds",
  },
  {
    id: "Button.group.static",
    says: "Button.Group and Button.GroupSection are static members of Button",
    about: "export Button.Group",
    fixture: button(),
    assert: ({ exports }) => {
      const holder = Object(exports.Button);
      expect(typeof Reflect.get(holder, "Group"), "Button.Group").toBe("function");
      expect(typeof Reflect.get(holder, "GroupSection"), "Button.GroupSection").toBe("function");
    },
    status: "holds",
  },
  {
    id: "Button.group.root",
    says: 'Button.Group renders role="group" with data-orientation="horizontal" by default',
    about: "export Button.Group",
    fixture: group(),
    assert: ({ root }) => {
      expect(root.getAttribute("role"), "role").toBe("group");
      expect(root.getAttribute("data-orientation"), "data-orientation").toBe("horizontal");
    },
    status: "holds",
  },
  {
    id: "Button.group.vertical",
    says: 'Button.Group orientation="vertical" writes data-orientation="vertical"',
    about: "export Button.Group",
    fixture: group({ orientation: "vertical" }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-orientation"), "data-orientation").toBe("vertical");
    },
    status: "holds",
  },
  {
    id: "Button.group.border-width",
    says: "Button.Group borderWidth=2 sets --button-border-width",
    about: "export Button.Group",
    fixture: group({ borderWidth: 2 }),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-border-width"), "--button-border-width").toBe("0.125rem");
    },
    status: "holds",
  },
  {
    id: "Button.group-section.size-variables",
    says: 'Button.GroupSection size="md" sets --section-height',
    about: "export Button.GroupSection",
    fixture: fixture("Button.GroupSection", { size: "md" }, "Section"),
    assert: ({ root }) => {
      expect(variableOf(root, "--section-height"), "--section-height").not.toBe("");
    },
    status: "holds",
  },
  {
    id: "Button.group.axe",
    says: "axe finds no violation in a Button.Group of two named buttons",
    about: "export Button.Group",
    fixture: group(),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
];
