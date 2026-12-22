import { expect } from "vite-plus/test";
import {
  button,
  buttonLabel,
  computed,
  computedAs,
  elementRoot,
  fixture,
  group,
  palettes,
  radiusLengths,
  testColours,
  unbuilt,
  unbuiltButton,
} from "#/spec/fixtures.ts";
import type {
  ComponentPath,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { linkRoot } from "#/spec/format.ts";
import { rootPromises, sharedSuite, still } from "#/spec/shared.ts";

const reference = {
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

type Entry = FunctionEntry<typeof reference>;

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
const colourVariables = [
  "--button-bg",
  "--button-hover",
  "--button-color",
  "--button-bd",
  "--button-hover-color",
] as const;
const sizeVariables = ["--button-height", "--button-padding-x", "--button-fz"] as const;

function variableOf(root: HTMLElement, variable: string): string {
  return getComputedStyle(root).getPropertyValue(variable);
}

const namedLengths = {
  xs: { narrow: ["36px", "12px", "14px"], wide: ["32px", "12px", "14px"] },
  sm: { narrow: ["40px", "16px", "14px"], wide: ["36px", "16px", "14px"] },
  md: { narrow: ["44px", "16px", "16px"], wide: ["40px", "16px", "16px"] },
  lg: { narrow: ["48px", "20px", "18px"], wide: ["44px", "20px", "18px"] },
  xl: { narrow: ["56px", "24px", "20px"], wide: ["52px", "24px", "20px"] },
} as const;

const viewportWidths = { narrow: 767, wide: 768 } as const;
const viewports = ["narrow", "wide"] as const;

const compactLengths = {
  "compact-xs": ["28px", "7px", "14px"],
  "compact-sm": ["32px", "8px", "14px"],
  "compact-md": ["36px", "10px", "16px"],
  "compact-lg": ["40px", "12px", "18px"],
  "compact-xl": ["48px", "14px", "20px"],
} as const;

function lengthsOf(root: HTMLElement) {
  return ["height", "padding-left", "font-size"].map((property) => computed(root, property));
}

async function followsTheNamedSizes({ root, update, atWidth }: Rendered): Promise<void> {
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

const shared = sharedSuite({
  component: "Button",
  reference,
  fixture: (props) => unbuiltButton({ loading: true, leftSection: "$", ...props }),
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
    "static varsResolver": "Button 3",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

const variantEntries: Entry[] = [
  ...builtVariants.map((variant): Entry => ({
    id: `Button.variant.${variant}`,
    says: `variant="${variant}" writes data-variant="${variant}" on the root`,
    about: "prop variant",
    fixture: button({ variant }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
    },
    status: "holds",
  })),
  ...colourVariables.map((variable): Entry => ({
    id: `Button.color.variable-${variable.slice("--button-".length)}`,
    says: `variant="filled" color="red" sets ${variable}, the colour variable of that name`,
    about: `variable ${variable}`,
    fixture: button({ variant: "filled", color: "red" }),
    assert: ({ root }) => {
      expect(variableOf(root, variable), `${variable} is set`).not.toBe("");
    },
    status: "holds",
  })),
  {
    id: "Button.color.unset",
    says: "with no color and no variant, --button-color is set and --button-bg, --button-hover and --button-bd are unset",
    about: "prop color",
    fixture: button(),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-color"), "--button-color is set").not.toBe("");
      for (const variable of ["--button-bg", "--button-hover", "--button-bd"]) {
        expect(variableOf(root, variable), `${variable} is unset`).toBe("");
      }
    },
    status: "holds",
  },
  {
    id: "Button.color.palettes",
    says: "every palette name paints a filled root in a colour of its own, and no color paints it in the primary colour, blue",
    about: "prop color",
    fixture: button({ variant: "filled", ...still }),
    assert: ({ root, update }) => {
      const unset = computed(root, "background-color");
      const painted = palettes.map((color) => {
        update({ color });
        return [color, computed(root, "background-color")] as const;
      });
      expect(new Set(painted.map(([, colour]) => colour)).size, "colours").toBe(palettes.length);
      expect(Object.fromEntries(painted)["blue"], "the primary colour").toBe(unset);
    },
    status: "holds",
  },
  {
    id: "Button.color.value",
    says: "color paints a filled root in a CSS colour or a palette's shade",
    about: "prop color",
    fixture: button({ variant: "filled", color: testColours.olive, ...still }),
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
  ...(
    [
      ["Button", "Button.color.theme-variant", "--button-bg", unbuiltButton],
      [
        "Button.GroupSection",
        "Button.group-section.theme-variant",
        "--section-bg",
        (props: Props) => unbuilt("Button.GroupSection", props, "Section"),
      ],
    ] as const
  ).map(([component, id, variable, member]): Entry => ({
    id,
    says: `a variant a theme's defaults give a ${component} sets ${variable}, as one given as a prop does`,
    about: "prop variant",
    fixture: {
      ...member({}),
      provider: {
        unbuilt: {
          theme: {
            components: { [component.replace(".", "")]: { defaultProps: { variant: "light" } } },
          },
        },
      },
    },
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe("light");
      expect(variableOf(root, variable), variable).not.toBe("");
    },
    status: "holds",
  })),
  {
    id: "Button.gradient.image",
    says: 'variant="gradient" with gradient draws a linear gradient as its background image',
    about: "prop gradient",
    fixture: button({ variant: "gradient", gradient: { from: "red", to: "blue", deg: 90 } }),
    assert: ({ root }) => {
      expect(getComputedStyle(root).backgroundImage, "background image").toMatch(
        /^linear-gradient/,
      );
    },
    status: "holds",
  },
  {
    id: "Button.auto-contrast.default",
    says: "autoContrast is on unless false is given: a filled yellow Button's text is the one autoContrast picks",
    about: "prop autoContrast",
    fixture: button({ color: "yellow" }),
    assert: ({ root, update }) => {
      const unset = getComputedStyle(root).color;
      update({ autoContrast: false });
      expect(getComputedStyle(root).color, "the text without autoContrast").not.toBe(unset);
      update({ autoContrast: true });
      expect(getComputedStyle(root).color, "the text with autoContrast").toBe(unset);
    },
    status: "holds",
  },
];

const sizeEntries: Entry[] = [
  ...sizeVariables.map((variable): Entry => ({
    id: `Button.size.variable-${variable.slice("--button-".length)}`,
    says: `size="lg" sets ${variable} on the root, to a length the default size does not give it`,
    about: `variable ${variable}`,
    fixture: button({ size: "lg" }),
    assert: ({ root, update }) => {
      const given = variableOf(root, variable);
      expect(given, `${variable} is set`).not.toBe("");
      update({ size: undefined });
      expect(variableOf(root, variable), `${variable} follows the size`).not.toBe(given);
    },
    status: "holds",
  })),
  {
    id: "Button.vars.over-size",
    says: 'vars sets --button-height on the root over the length size="lg" gives it',
    about: "variable --button-height",
    fixture: unbuiltButton({
      size: "lg",
      vars: () => ({ root: { "--button-height": "3.25rem" } }),
    }),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-height"), "--button-height from vars").toBe("3.25rem");
    },
    status: "holds",
  },
  {
    id: "Button.size.named",
    says: 'size="lg" writes data-size="lg" on the root',
    about: "prop size",
    fixture: button({ size: "lg" }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-size"), "data-size").toBe("lg");
    },
    status: "holds",
  },
  {
    id: "Button.size.compact-data",
    says: 'size="compact-sm" writes data-size="compact-sm" on the root',
    about: "prop size",
    fixture: button({ size: "compact-sm" }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-size"), "data-size").toBe("compact-sm");
    },
    status: "holds",
  },
  {
    id: "Button.size.scale",
    says: "each size from xs to xl gives the root the control scale's height, padding and font size, xs in the font size of sm, and no size gives it sm's",
    about: "prop size",
    fixture: button(),
    assert: followsTheNamedSizes,
    status: "holds",
  },
  {
    id: "Button.size.compact",
    says: "each compact size gives the root its own lower height and narrower padding, in the font size of the step it is named after, compact-xs in that of sm",
    about: "prop size",
    fixture: button(),
    assert: ({ root, update }) => {
      for (const [size, lengths] of Object.entries(compactLengths)) {
        update({ size });
        expect(lengthsOf(root), size).toEqual(lengths);
      }
    },
    status: "holds",
  },
  {
    id: "Button.size.length",
    says: "a size of 40 or 2.5rem gives the root that height, padding and font size",
    about: "prop size",
    fixture: button({ size: 40 }),
    assert: ({ root, update }) => {
      expect(lengthsOf(root), "a number of pixels").toEqual(["40px", "40px", "40px"]);
      update({ size: "2.5rem" });
      expect(lengthsOf(root), "a CSS length").toEqual(["40px", "40px", "40px"]);
    },
    status: "holds",
  },
  {
    id: "Button.size.unstyled",
    says: "unstyled drops the look and keeps the size's variables, for a compact size as for a named one",
    about: "prop size",
    fixture: fixture("Button", { unstyled: true, size: "lg" }, buttonLabel),
    assert: async ({ root, update, atWidth }) => {
      const variables = () =>
        sizeVariables.map((variable) => computedAs("width", variableOf(root, variable)));
      await atWidth(viewportWidths.wide, () => {
        expect(computed(root, "padding-left"), "the look").not.toBe("20px");
        expect(variables(), "lg").toEqual(namedLengths.lg.wide);
        update({ size: "compact-lg" });
        expect(variables(), "compact-lg").toEqual(compactLengths["compact-lg"]);
      });
    },
    status: "holds",
  },
  {
    id: "Button.radius.scale",
    says: "each radius from xs to xl gives the root that step of the radius scale, and 10 gives it 10 pixels",
    about: "prop radius",
    fixture: button(),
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
    id: "Button.radius.variable",
    says: 'radius="lg" sets --button-radius on the root, to a radius the default does not give it',
    about: "prop radius",
    fixture: button({ radius: "lg" }),
    assert: ({ root, update }) => {
      const given = variableOf(root, "--button-radius");
      expect(given, "--button-radius is set").not.toBe("");
      update({ radius: undefined });
      expect(variableOf(root, "--button-radius"), "--button-radius follows the radius").not.toBe(
        given,
      );
    },
    status: "holds",
  },
  {
    id: "Button.radius.unset",
    says: "with no radius, --button-radius is unset, so the root takes the theme's default radius",
    about: "variable --button-radius",
    fixture: button(),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-radius"), "--button-radius is unset").toBe("");
    },
    status: "holds",
  },
  {
    id: "Button.justify.variable",
    says: 'justify="space-between" sets --button-justify on the root',
    about: "prop justify",
    fixture: unbuiltButton({ justify: "space-between" }),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-justify"), "--button-justify").toBe("space-between");
    },
    status: "holds",
  },
  {
    id: "Button.justify.unset",
    says: "with no justify, --button-justify is unset",
    about: "variable --button-justify",
    fixture: button(),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-justify"), "--button-justify is unset").toBe("");
    },
    status: "holds",
  },
];

const rootEntries: Entry[] = [
  {
    id: "Button.component.default",
    says: "with no component the root is a native button",
    about: "prop component",
    fixture: button(),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Button.type.default",
    says: 'with no component the root has type="button"',
    about: "prop component",
    fixture: button(),
    assert: ({ root }) => {
      expect(root.getAttribute("type"), "type").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Button.type.given",
    says: 'type="submit" replaces the default type, and a type of undefined leaves it',
    about: "prop component",
    fixture: button({ type: "submit" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("type"), "type").toBe("submit");
      update({ type: undefined });
      expect(root.getAttribute("type"), "type of undefined").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Button.render-root.type",
    says: 'a button that renderRoot returns with the props it is given has type="button", as with no renderRoot',
    about: "prop component",
    fixture: unbuiltButton({ renderRoot: elementRoot("button") }),
    assert: ({ root }) => {
      expect(root.getAttribute("type"), "type under renderRoot").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Button.component.function",
    says: "component given a function renders what it returns, given the attributes and class Button puts on its root, and no type",
    about: "prop component",
    fixture: unbuiltButton({ component: elementRoot("article"), "data-given": "given" }),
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
      id: "Button.disabled.link",
      says: "a disabled Button on a link or an element renderRoot returns has data-disabled, calls no onClick and does not follow the link",
      about: "prop disabled",
      fixture: unbuiltButton({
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
    } satisfies Entry;
  })(),
  (() => {
    const calls: string[] = [];
    return {
      id: "Button.events.handlers",
      says: "onFocus, onClick and onBlur are each called once as the root takes focus, is clicked and loses focus",
      about: "part root",
      fixture: button({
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
    } satisfies Entry;
  })(),
  {
    id: "Button.component.element",
    says: 'as component="a" the root is a link and carries no type',
    about: "prop component",
    fixture: unbuiltButton({ component: "a" }),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("a");
      expect(root.hasAttribute("type"), "type of a link").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Button.variant.unset",
    says: 'with no variant the root has data-variant="filled"',
    about: "prop variant",
    fixture: button(),
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe("filled");
    },
    status: "holds",
  },
  {
    id: "Button.root.children",
    says: "children render inside the label part, inside the inner part, inside the root",
    about: "prop children",
    fixture: button(),
    assert: ({ root, at }) => {
      expect(at({ part: "inner" }).parentElement, "the inner part's parent").toBe(root);
      expect(at({ part: "label" }).parentElement, "the label's parent").toBe(at({ part: "inner" }));
      expect(at({ part: "label" }).textContent, "the label").toBe(buttonLabel);
    },
    status: "holds",
  },
  {
    id: "Button.full-width.data",
    says: "fullWidth writes data-block on the root",
    about: "prop fullWidth",
    fixture: unbuiltButton({ fullWidth: true }),
    assert: ({ root }) => {
      expect(root.hasAttribute("data-block"), "data-block").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.full-width.link",
    says: "a full-width Button on a link is as wide as the block it is in, its padding and border counted",
    about: "prop fullWidth",
    fixture: unbuiltButton({ component: "a", fullWidth: true }),
    assert: ({ root }) => {
      const block = document.createElement("div");
      root.before(block);
      const { offsetWidth } = block;
      block.remove();
      expect(root.offsetWidth, "the width").toBe(offsetWidth);
    },
    status: "holds",
  },
  {
    id: "Button.section.left",
    says: 'leftSection renders a section part with data-position="left" before the label, and writes data-with-left-section',
    about: "prop leftSection",
    fixture: unbuiltButton({ leftSection: "test-left-section" }),
    assert: ({ root, at }) => {
      const section = at({ part: "section" });
      expect(section.getAttribute("data-position"), "data-position").toBe("left");
      expect(section.textContent, "the section").toBe("test-left-section");
      expect(section.nextElementSibling, "after the section").toBe(at({ part: "label" }));
      expect(root.hasAttribute("data-with-left-section"), "data-with-left-section").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.section.right",
    says: 'rightSection renders a section part with data-position="right" after the label, and writes data-with-right-section',
    about: "prop rightSection",
    fixture: unbuiltButton({ rightSection: "test-right-section" }),
    assert: ({ root, at }) => {
      const section = at({ part: "section" });
      expect(section.getAttribute("data-position"), "data-position").toBe("right");
      expect(section.textContent, "the section").toBe("test-right-section");
      expect(section.previousElementSibling, "before the section").toBe(at({ part: "label" }));
      expect(root.hasAttribute("data-with-right-section"), "data-with-right-section").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.disabled.attribute",
    says: "disabled sets the disabled attribute, and false removes it",
    about: "prop disabled",
    fixture: button({ disabled: true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("disabled"), "disabled").toBe(true);
      update({ disabled: false });
      expect(root.hasAttribute("disabled"), "disabled after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Button.disabled.data",
    says: "disabled writes data-disabled, and false removes it",
    about: "prop disabled",
    fixture: button({ disabled: true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      update({ disabled: false });
      expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Button.data-disabled.data",
    says: "data-disabled writes data-disabled and no disabled attribute, and false removes it",
    about: "prop data-disabled",
    fixture: button({ "data-disabled": true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      expect(root.hasAttribute("disabled"), "disabled").toBe(false);
      update({ "data-disabled": false });
      expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Button.data-disabled.beside-disabled",
    says: "data-disabled={false} leaves the data-disabled that disabled writes",
    about: "prop data-disabled",
    fixture: button({ disabled: true, "data-disabled": false }),
    assert: ({ root }) => {
      expect(root.hasAttribute("disabled"), "disabled").toBe(true);
      expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.section.nothing",
    says: "a section of false, null or an empty string renders no section part, and 0 renders one",
    about: "prop leftSection",
    fixture: unbuiltButton({ leftSection: false, rightSection: "" }),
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
    id: "Button.loading.data",
    says: "loading writes data-loading on the root and the label, and false removes it",
    about: "prop loading",
    fixture: unbuiltButton({ loading: true }),
    assert: ({ root, at, update }) => {
      expect(root.hasAttribute("data-loading"), "data-loading").toBe(true);
      expect(at({ part: "label" }).hasAttribute("data-loading"), "the label's data-loading").toBe(
        true,
      );
      update({ loading: false });
      expect(root.hasAttribute("data-loading"), "data-loading after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Button.loading.loader",
    says: "a loading Button renders the loader part, hidden from assistive technology",
    about: "part loader",
    fixture: unbuiltButton({ loading: true }),
    assert: ({ at }) => {
      expect(at({ part: "loader" }).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
    },
    status: "holds",
  },
  {
    id: "Button.loading.aria",
    says: 'a loading Button has aria-disabled="true" and aria-busy="true"',
    about: "prop loading",
    fixture: unbuiltButton({ loading: true }),
    assert: ({ root }) => {
      expect(root.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      expect(root.getAttribute("aria-busy"), "aria-busy").toBe("true");
    },
    status: "holds",
  },
  {
    id: "Button.loading.loader-props",
    says: "loaderProps reach the loader",
    about: "prop loaderProps",
    fixture: unbuiltButton({ loading: true, loaderProps: { "data-test-loader": "" } }),
    assert: ({ container }) => {
      expect(container.querySelector("[data-test-loader]"), "the loader").not.toBeNull();
    },
    status: "holds",
  },
  {
    id: "Button.accessibility.axe",
    says: "axe finds no violation in a Button named by aria-label",
    about: "export Button",
    fixture: button({ "aria-label": "test" }, []),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
];

const bareGroup = (props: Props): Fixture =>
  unbuilt("Button.Group", props, [button({}, "One"), button({}, "Two")]);
const groupSection = (props: Props): Fixture => unbuilt("Button.GroupSection", props, "Section");

function memberPromises(
  component: ComponentPath,
  member: (props: Props) => Fixture,
  variable: `--${string}`,
  variant: "holds" | "Button 3",
): Entry[] {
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
    ...rootPromises({ component, fixture: member }),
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

const groupEntries: Entry[] = [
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
  ...(["bg", "color", "bd"] as const).map((name): Entry => ({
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
      const painted = palettes.map((color) => {
        update({ color });
        return computed(root, "background-color");
      });
      expect(new Set(painted).size, "colours").toBe(palettes.length);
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

export const buttonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    ...rootPromises<typeof reference>({ component: "Button", fixture: unbuiltButton }),
    {
      id: "Button.unstyled.look",
      says: "unstyled drops the look of every part and keeps their stable classes, the type and the data attributes",
      about: "every part",
      fixture: unbuiltButton({ unstyled: true, size: "lg", leftSection: "$", ...still }),
      assert: ({ root, parts, container, update }) => {
        const native = document.createElement("button");
        container.append(native);
        const browserLook = computed(native, "background-color");
        native.remove();
        expect(computed(root, "background-color"), "unstyled").toBe(browserLook);
        expect(parts(), "parts").toEqual(["inner", "label", "root", "section"]);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
        update({ unstyled: false });
        expect(computed(root, "background-color"), "unstyled={false}").not.toBe(browserLook);
      },
      status: "holds",
    },
    ...rootEntries,
    ...variantEntries,
    ...sizeEntries,
    ...groupEntries,
  ],
};
