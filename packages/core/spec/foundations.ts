import { expect } from "vite-plus/test";
import {
  backgroundOf,
  brandShades,
  breakpointPixels,
  computed,
  fixture,
  testColours,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import { type Fixture, type FunctionSpec, type Props, type Reference } from "#/spec/format.ts";

const reference = {
  props: [
    "color",
    "radius",
    "theme",
    "theme.primaryShade",
    "theme.defaultGradient",
    "theme.defaultRadius",
    "theme.components",
    "theme.colors",
    "theme.white",
    "theme.black",
    "theme.autoContrast",
    "theme.luminanceThreshold",
    "theme.spacing",
    "theme.scale",
    "theme.breakpoints",
    "theme.fontWeights",
    "theme.fontSmoothing",
    "theme.cursorType",
    "theme.disabledOpacity",
    "theme.focusRing",
    "theme.focusClassName",
    "theme.activeClassName",
    "theme.other",
  ],
  parts: [],
  variables: [],
  exports: [],
} as const satisfies Reference;

const pressableSurfaces = ["Badge", "BackgroundImage", "Card", "ColorSwatch", "Paper"] as const;

function radiusOf(element: HTMLElement): string {
  return getComputedStyle(element).borderTopLeftRadius;
}

const ownBreakpoints = { md: "500px", tablet: "35em" } as const;

type Theme = { readonly primaryColor?: string };

function variableOf(element: HTMLElement, variable: string): string {
  return getComputedStyle(element).getPropertyValue(variable);
}

function themedBox(props: Props): Fixture {
  return {
    ...unbuilt("Box", props, "Content"),
    provider: { props: { theme: { primaryColor: "grape" } } },
  };
}

export const foundationsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "orange is a palette of its own: a filled orange Button is not painted as a yellow one",
      about: "prop color",
      fixture: fixture("Button", { color: "orange" }, "Save"),
      assert: ({ root, update }) => {
        const orange = getComputedStyle(root).backgroundColor;
        update({ color: "yellow" });
        expect(getComputedStyle(root).backgroundColor, "orange differs from yellow").not.toBe(
          orange,
        );
      },
      status: "holds",
    },
    {
      says: 'the variant table paints variant="white" in the text colour the outline variant draws',
      about: "prop color",
      fixture: fixture("Button", { variant: "white", color: "red" }, "Save"),
      assert: ({ root, update }) => {
        const text = getComputedStyle(root).color;
        update({ variant: "outline" });
        expect(getComputedStyle(root).color, "the white text is the outline's").toBe(text);
      },
      status: "holds",
    },
    {
      says: "a radius given as a number of pixels draws as that many pixels in rem",
      about: "prop radius",
      fixture: fixture("Button", { radius: 8 }, "Save"),
      assert: ({ root, update }) => {
        const given = radiusOf(root);
        update({ radius: undefined });
        expect(radiusOf(root), "radius 8 against the default radius").not.toBe(given);
        update({ radius: "0.5rem" });
        expect(radiusOf(root), "radius 8 against 0.5rem").toBe(given);
      },
      status: "holds",
    },
    {
      says: 'a theme\'s primaryShade of 8 paints a filled Button as color="blue.8" does',
      about: "prop theme.primaryShade",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { props: { theme: { primaryShade: { light: 8, dark: 8 } } } },
      },
      assert: ({ root, update }) => {
        const themed = getComputedStyle(root).backgroundColor;
        update({ color: "blue.8" });
        expect(getComputedStyle(root).backgroundColor, "primaryShade picks the filled shade").toBe(
          themed,
        );
      },
      status: "holds",
    },
    {
      says: 'a theme\'s defaultGradient is the gradient of a Button given variant="gradient" and no gradient',
      about: "prop theme.defaultGradient",
      fixture: {
        ...fixture("Button", { variant: "gradient" }, "Save"),
        provider: {
          props: { theme: { defaultGradient: { from: "red", to: "lime", deg: 90 } } },
        },
      },
      assert: ({ root, update }) => {
        const themed = getComputedStyle(root).backgroundImage;
        expect(themed, "the theme's gradient").toMatch(/^linear-gradient/);
        update({ gradient: { from: "red", to: "lime", deg: 90 } });
        expect(getComputedStyle(root).backgroundImage, "the same gradient given").toBe(themed);
      },
      status: "holds",
    },
    {
      says: "a theme's defaultRadius of xs is the radius of a Button given none",
      about: "prop theme.defaultRadius",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { props: { theme: { defaultRadius: "xs" } } },
      },
      assert: ({ root, update }) => {
        const themed = radiusOf(root);
        update({ radius: "xs" });
        expect(radiusOf(root), "defaultRadius").toBe(themed);
      },
      status: "holds",
    },
    {
      says: "a theme's colors adds a palette that a filled Button names as color and paints in its shade 6",
      about: "prop theme.colors",
      fixture: {
        ...unbuilt("Button", { color: "brand" }, "Save"),
        provider: { props: { theme: { colors: { brand: brandShades } } } },
      },
      assert: ({ root }) => {
        expect(backgroundOf(root), "brand").toBe(testColours.salmon);
      },
      status: "holds",
    },
    {
      says: "a filled Button given a theme palette's shade as color.3 paints that shade",
      about: "prop theme.colors",
      fixture: {
        ...unbuilt("Button", { color: "brand.3" }, "Save"),
        provider: { props: { theme: { colors: { brand: brandShades } } } },
      },
      assert: ({ root }) => {
        expect(backgroundOf(root), "brand.3").toBe(testColours.olive);
      },
      status: "holds",
    },
    {
      says: "a theme's palette of fewer than ten colours writes nothing, so a Button that names it takes the primary palette",
      about: "prop theme.colors",
      fixture: {
        ...unbuilt("Button", { color: "brand" }, "Save"),
        provider: { unbuilt: { theme: { colors: { brand: brandShades.slice(0, 9) } } } },
      },
      assert: ({ root, update }) => {
        const named = backgroundOf(root);
        update({ color: undefined });
        expect(named, "the primary palette").toBe(backgroundOf(root));
      },
      status: "holds",
    },
    {
      says: "a theme's white is the text on a filled Button given autoContrast={false}",
      about: "prop theme.white",
      fixture: {
        ...fixture("Button", { autoContrast: false }, "Save"),
        provider: { props: { theme: { white: testColours.olive } } },
      },
      assert: ({ root }) => {
        expect(textOf(root), "white").toBe(testColours.olive);
      },
      status: "holds",
    },
    {
      says: "a theme's black is the text on a filled Button of a theme palette whose shade 6 is light",
      about: "prop theme.black",
      fixture: {
        ...unbuilt("Button", { color: "brand" }, "Save"),
        provider: {
          props: { theme: { colors: { brand: brandShades }, black: testColours.olive } },
        },
      },
      assert: ({ root }) => {
        expect(textOf(root), "black").toBe(testColours.olive);
      },
      status: "holds",
    },
    {
      says: "a theme's autoContrast={false} makes the text on a filled Button given none the one autoContrast={false} gives, and the Button's own autoContrast wins over it",
      about: "prop theme.autoContrast",
      fixture: {
        ...fixture("Button", { color: "yellow.4" }, "Save"),
        provider: { props: { theme: { autoContrast: false } } },
      },
      assert: ({ root, update }) => {
        const themed = textOf(root);
        update({ autoContrast: false });
        expect(textOf(root), "theme autoContrast").toBe(themed);
        update({ autoContrast: true });
        expect(textOf(root), "own autoContrast").not.toBe(themed);
      },
      status: "holds",
    },
    {
      says: "a theme's luminanceThreshold of 0.5 gives a filled #777777 Button the text of a black one and a #cccccc Button the text of a white one",
      about: "prop theme.luminanceThreshold",
      fixture: {
        ...fixture("Button", { color: "#777777" }, "Save"),
        provider: { props: { theme: { luminanceThreshold: 0.5 } } },
      },
      assert: ({ root, update }) => {
        const below = textOf(root);
        update({ color: "#cccccc" });
        const above = textOf(root);
        update({ color: "#000000" });
        expect(textOf(root), "below 0.5").toBe(below);
        update({ color: "#ffffff" });
        expect(textOf(root), "above 0.5").toBe(above);
      },
      status: "holds",
    },
    {
      says: "a name of the app's own in the theme's spacing, fontSizes, lineHeights, radius and shadows is one that style props, their negative form and components take",
      about: "prop theme.spacing",
      fixture: fixture(
        "OsechiProvider",
        {
          theme: {
            spacing: { huge: "50px" },
            fontSizes: { huge: "40px" },
            lineHeights: { huge: "60px" },
            radius: { huge: "30px" },
            shadows: { huge: "rgb(1, 2, 3) 0px 0px 9px 0px" },
            defaultRadius: "huge",
          },
        },
        [
          fixture("Box", { p: "huge", mt: "-huge", fz: "huge", lh: "huge", bdrs: "huge" }, "Box"),
          fixture("Paper", { shadow: "huge", radius: "huge" }, "Paper"),
          fixture("Stack", { gap: "huge" }, "Stack"),
          fixture("Button", {}, "Button"),
          fixture("InputDescription", { size: "huge" }, "Description"),
        ],
      ),
      assert: ({ container }) => {
        const [box, paper, stack, button, description] = [
          ...container.querySelectorAll(":scope > :not(style)"),
        ];
        expect(computed(box, "padding-top"), "p").toBe("50px");
        expect(computed(box, "margin-top"), "a negative mt").toBe("-50px");
        expect(computed(box, "font-size"), "fz").toBe("40px");
        expect(computed(box, "line-height"), "lh").toBe("60px");
        expect(computed(box, "border-top-left-radius"), "bdrs").toBe("30px");
        expect(computed(paper, "box-shadow"), "shadow").toBe("rgb(1, 2, 3) 0px 0px 9px 0px");
        expect(computed(paper, "border-top-left-radius"), "radius").toBe("30px");
        expect(computed(stack, "row-gap"), "gap").toBe("50px");
        expect(computed(button, "border-top-left-radius"), "defaultRadius").toBe("30px");
        expect(computed(description, "font-size"), "a message's size").toBe("38px");
      },
      status: "holds",
    },
    {
      says: "a shade past the tenth of a theme's palette is one that a style prop, a component and getThemeColor take, and one past its last is none",
      about: "prop theme.colors",
      fixture: fixture(
        "OsechiProvider",
        { theme: { colors: { brand: [...brandShades, "#010203", "#040506"] } } },
        [
          fixture("Box", { bg: "brand.11" }, "Box"),
          fixture("Button", { color: "brand.10" }, "Button"),
          fixture("Button", { color: "brand.12" }, "Past the last"),
          fixture("Button", {}, "Plain"),
        ],
      ),
      assert: ({ container }) => {
        const [box, button, past, plain] = [
          ...container.querySelectorAll(":scope > :not(style)"),
        ].map((element) => computed(element, "background-color"));
        expect(box, "bg").toBe("rgb(4, 5, 6)");
        expect(button, "color").toBe("rgb(1, 2, 3)");
        expect(past, "past the last").toBe(plain);
      },
      status: "holds",
    },
    {
      says: "a theme's scale multiplies each length of the library, and a number of pixels an app gives, as a number or as a string, and leaves a length in another unit",
      about: "prop theme.scale",
      fixture: fixture("OsechiProvider", { theme: { scale: 2 } }, [
        fixture("Box", { p: 16, m: "md", w: "10rem", bd: "3px solid red" }, "Box"),
        fixture("Button", {}, "Button"),
        fixture("Button", { size: "compact-sm" }, "Compact"),
        fixture("Badge", {}, "Badge"),
        fixture("Day", { date: "2022-02-03" }),
        fixture("Overlay", { blur: "4px" }),
        fixture("InputDescription", { size: "sm" }, "Description"),
        fixture("Stack", { gap: "12px" }, "Stack"),
        fixture("Paper", { withBorder: true }, "Paper"),
      ]),
      assert: ({ container, update }) => {
        const sizes = () => {
          const [box, button, compact, badge, day, overlay, description, stack, paper] = [
            ...container.querySelectorAll(":scope > :not(style)"),
          ].map((element) => getComputedStyle(element));
          const pixels = (written: string | undefined) => Number.parseFloat(written ?? "");
          return {
            scaled: [
              box?.paddingTop,
              box?.marginTop,
              box?.borderTopWidth,
              button?.height,
              button?.fontSize,
              button?.paddingLeft,
              compact?.height,
              badge?.height,
              day?.height,
              overlay?.backdropFilter.slice("blur(".length),
              description?.fontSize,
              stack?.rowGap,
              paper?.borderTopWidth,
            ].map(pixels),
            width: box?.width,
          };
        };
        const large = sizes();
        update({ theme: {} });
        const plain = sizes();
        expect(plain.scaled.every((size) => size > 0)).toBe(true);
        expect(large.scaled).toEqual(plain.scaled.map((size) => size * 2));
        expect(large.width, "a width written as a string").toBe(plain.width);
      },
      status: "holds",
    },
    {
      says: "a theme's scale multiplies the lengths that a Combobox writes for its size",
      about: "prop theme.scale",
      fixture: fixture("OsechiProvider", { theme: { scale: 2 } }, [
        fixture("Combobox", {}, [
          fixture("Combobox.Options", {}, [fixture("Combobox.Empty", {}, "None")]),
          fixture("Combobox.Chevron", { size: "md" }),
        ]),
      ]),
      assert: ({ container }) => {
        const styleOf = (selector: string) => {
          const element = container.querySelector(selector);
          if (element === null) throw new Error(`Nothing matches ${selector}.`);
          return getComputedStyle(element);
        };
        expect(styleOf("[role=listbox] > *").padding).toBe("12px 20px");
        expect(styleOf("[data-combobox-chevron]").height).toBe("40px");
      },
      status: "holds",
    },
    {
      says: "a theme's breakpoints give the library's names other widths and add names of the app's own, in a style prop, a component's responsive prop, a grid that follows its container, hiddenFrom and visibleFrom, in the order of the widths",
      about: "prop theme.breakpoints",
      fixture: fixture("OsechiProvider", { theme: { breakpoints: ownBreakpoints } }, [
        unbuilt("Box", { p: { base: 1, tablet: 3, md: 2, lg: "inherit" }, pt: 5 }, "Box"),
        unbuilt("Flex", { direction: { tablet: "column" }, gap: { md: 4 } }, "Flex"),
        unbuilt("SimpleGrid", { cols: { base: 1, md: 2, tablet: 3 } }, "Grid"),
        unbuilt("Box", { hiddenFrom: "tablet" }, "Hidden from"),
        unbuilt("Box", { visibleFrom: "md" }, "Visible from"),
        unbuilt("Box", { w: 600 }, [
          unbuilt("SimpleGrid", { type: "container", cols: { base: 1, md: 2, tablet: 3 } }, "Grid"),
        ]),
      ]),
      assert: async ({ container, atWidth }) => {
        const look = () => {
          const [box, flex, grid, hidden, visible, inBox] = [
            ...container.querySelectorAll<HTMLElement>(":scope > :not(style)"),
          ];
          const read = (element: Element | null | undefined, property: string) =>
            element ? getComputedStyle(element).getPropertyValue(property) : undefined;
          const columns = (element: Element | null | undefined) =>
            read(element, "grid-template-columns")?.split(" ").length;
          return {
            padding: [read(box, "padding-bottom"), read(box, "padding-top")],
            flex: [read(flex, "flex-direction"), read(flex, "row-gap")],
            columns: columns(grid),
            shown: [read(hidden, "display"), read(visible, "display")],
            columnsOfTheContainer: columns(inBox?.querySelector(".osechi-SimpleGrid-root")),
          };
        };
        const columnsOfTheContainer = 3;
        const seen: unknown[] = [];
        for (const width of [499, 500, 559, 560]) {
          await atWidth(width, () => void seen.push(look()));
        }
        const below = {
          padding: ["1px", "5px"],
          flex: ["row", "normal"],
          columns: 1,
          shown: ["block", "none"],
          columnsOfTheContainer,
        };
        const atMd = {
          padding: ["2px", "5px"],
          flex: ["row", "4px"],
          columns: 2,
          shown: ["block", "block"],
          columnsOfTheContainer,
        };
        const atTablet = {
          padding: ["3px", "5px"],
          flex: ["column", "4px"],
          columns: 3,
          shown: ["none", "block"],
          columnsOfTheContainer,
        };
        expect(seen).toEqual([below, atMd, atMd, atTablet]);
      },
      status: "holds",
    },
    {
      says: "hiddenFrom at a breakpoint of the theme's hides a root whose style gives it a display, and shows it with that display below",
      about: "prop theme.breakpoints",
      fixture: fixture("OsechiProvider", { theme: { breakpoints: ownBreakpoints } }, [
        unbuilt("Box", { hiddenFrom: "tablet", style: { display: "flex" } }, "Box"),
      ]),
      assert: async ({ container, atWidth }) => {
        const display = () =>
          computed(container.querySelector(":scope > :not(style)") ?? container, "display");
        await atWidth(559, () => expect(display(), "below tablet").toBe("flex"));
        await atWidth(560, () => expect(display(), "from tablet").toBe("none"));
      },
      status: "holds",
    },
    {
      says: "an inner theme's breakpoints move the widths inside it alone, one it does not give keeps the outer width, and inherit false gives the library's back",
      about: "prop theme.breakpoints",
      fixture: fixture("OsechiProvider", { theme: { breakpoints: ownBreakpoints } }, [
        unbuilt("Box", { p: { base: 1, md: 2, tablet: 3 } }, "Outer"),
        fixture("OsechiProvider", { theme: { breakpoints: { md: "600px", tablet: "junk" } } }, [
          unbuilt("Box", { p: { base: 1, md: 2, tablet: 3 } }, "Inner"),
        ]),
        fixture("OsechiProvider", { inherit: false }, [
          unbuilt("Box", { p: { base: 1, md: 2, tablet: 3 } }, "Library"),
        ]),
      ]),
      assert: async ({ container, atWidth }) => {
        const paddings = () =>
          [...container.querySelectorAll(":scope > :not(style)")].map((element) =>
            computed(element, "padding-top"),
          );
        const seen: unknown[] = [];
        for (const width of [500, 560, 600, breakpointPixels.md]) {
          await atWidth(width, () => void seen.push(paddings()));
        }
        expect(seen).toEqual([
          ["2px", "1px", "1px"],
          ["3px", "3px", "1px"],
          ["3px", "2px", "1px"],
          ["3px", "2px", "2px"],
        ]);
      },
      status: "holds",
    },
    {
      says: "primary names each shade of a longer palette that primaryColor names, in its token, a style prop and a component",
      about: "prop theme.colors",
      fixture: fixture(
        "OsechiProvider",
        {
          theme: {
            colors: { grape: [...brandShades, "#010203", "#040506"] },
            primaryColor: "grape",
          },
        },
        [
          unbuilt("Box", { bg: "primary.11" }, "Box"),
          unbuilt("Button", { color: "primary.10" }, "Button"),
        ],
      ),
      assert: ({ container }) => {
        const [box, button] = [...container.querySelectorAll(":scope > :not(style)")].map(
          (element) => computed(element, "background-color"),
        );
        expect(box, "bg").toBe("rgb(4, 5, 6)");
        expect(button, "color").toBe("rgb(1, 2, 3)");
      },
      status: "holds",
    },
    {
      says: "a scale of an inner provider multiplies the library's lengths under its selector alone, in place of the outer scale, and keeps the sizes of the outer theme",
      about: "prop theme.scale",
      fixture: fixture("OsechiProvider", { theme: { scale: 2, spacing: { md: "10px" } } }, [
        fixture("Box", { p: "xl" }, [fixture("Button", {}, "Outer")]),
        fixture("OsechiProvider", { theme: { scale: 3 }, cssVariablesSelector: "[data-inner]" }, [
          fixture("Box", { p: "xl", mt: "md", "data-inner": "" }, [fixture("Button", {}, "Inner")]),
        ]),
      ]),
      assert: ({ container }) => {
        const [outer = container, inner = container] = container.querySelectorAll("button");
        const heightOf = (button: Element) => Number.parseFloat(computed(button, "height"));
        const around = (button: Element, property: string) =>
          computed(button.parentElement ?? button, property);
        expect(around(outer, "padding-top"), "outer").toBe("64px");
        expect(around(inner, "padding-top"), "inner").toBe("96px");
        expect(around(inner, "margin-top"), "the outer theme's md").toBe("10px");
        expect(heightOf(inner) / heightOf(outer), "a height that a media query sets").toBe(1.5);
      },
      status: "holds",
    },
    {
      says: "an inner theme's radius of the name the outer defaultRadius gives is the default inside it, and a radius named default is one too",
      about: "prop theme.defaultRadius",
      fixture: fixture(
        "OsechiProvider",
        { theme: { radius: { huge: "30px" }, defaultRadius: "huge" } },
        [
          fixture("Button", {}, "Outer"),
          fixture(
            "OsechiProvider",
            { theme: { radius: { huge: "8px" } }, cssVariablesSelector: "[data-inner]" },
            [fixture("Box", { "data-inner": "" }, [fixture("Button", {}, "Inner")])],
          ),
          fixture(
            "OsechiProvider",
            { theme: { defaultRadius: "0px" }, cssVariablesSelector: "[data-square]" },
            [fixture("Box", { "data-square": "" }, [fixture("Button", {}, "Square")])],
          ),
        ],
      ),
      assert: ({ container, update }) => {
        const radii = () => [...container.querySelectorAll("button")].map(radiusOf);
        expect(radii()).toEqual(["30px", "8px", "0px"]);
        update({ theme: { radius: { default: "12px" }, defaultRadius: "default" } });
        expect(radii()[0], "a radius named default").toBe("12px");
        update({ theme: { radius: { default: "12px" }, defaultRadius: "md" } });
        expect(radii()[0], "a radius named default beside defaultRadius").toBe("12px");
        update({ theme: { radius: { default: "12px" } } });
        expect(radii(), "an outer radius named default").toEqual(["12px", "12px", "12px"]);
      },
      status: "holds",
    },
    {
      says: "inner sizes that are no lengths and an inner primaryColor that names no palette leave the outer sizes, the outer default radius and the outer primary, in the inner theme's own shades of it",
      about: "prop theme",
      fixture: fixture(
        "OsechiProvider",
        {
          theme: {
            colors: { grape: [...brandShades, "#010203", "#040506"] },
            primaryColor: "grape",
            radius: { huge: "30px" },
            spacing: { huge: "50px" },
            defaultRadius: "huge",
          },
        },
        [
          unbuilt(
            "OsechiProvider",
            {
              theme: {
                radius: { huge: "8px;" },
                spacing: { huge: "1px;" },
                colors: { grape: [...brandShades, "#010203", "#070809"] },
                primaryColor: "nope",
              },
              cssVariablesSelector: "[data-inner]",
            },
            [
              fixture("Box", { "data-inner": "" }, [
                unbuilt("Button", { color: "primary.11", mt: "huge" }, "Button"),
              ]),
            ],
          ),
        ],
      ),
      assert: ({ container }) => {
        const button = container.querySelector("button") ?? container;
        expect(radiusOf(button)).toBe("30px");
        expect(computed(button, "margin-top")).toBe("50px");
        expect(computed(button, "background-color")).toBe("rgb(7, 8, 9)");
      },
      status: "holds",
    },
    {
      says: "an inner primaryShade that is no shade changes neither a component nor a style prop under the outer one",
      about: "prop theme.primaryShade",
      fixture: fixture("OsechiProvider", { theme: { primaryShade: 4 } }, [
        unbuilt("OsechiProvider", { theme: { primaryShade: 12 } }, [
          fixture("Button", { color: "red" }, "Button"),
          fixture("Box", { bg: "red" }, "Box"),
        ]),
      ]),
      assert: ({ container }) => {
        const [button, box] = [...container.querySelectorAll("button, div")].map((element) =>
          computed(element, "background-color"),
        );
        expect(button).toBe(box);
      },
      status: "holds",
    },
    {
      says: "a theme's fontWeights.medium is the weight of a Button, and fontWeights.regular the one of a Text",
      about: "prop theme.fontWeights",
      fixture: {
        ...fixture("Box", {}, [fixture("Button", {}, "Save"), fixture("Text", {}, "Saved")]),
        provider: { props: { theme: { fontWeights: { regular: "300", medium: "800" } } } },
      },
      assert: ({ root }) => {
        const [button, text] = [...root.children].map((child) => computed(child, "font-weight"));
        expect(button, "Button").toBe("800");
        expect(text, "Text").toBe("300");
      },
      status: "holds",
    },
    {
      says: "a theme's cursorType of default is the cursor of a Button, and a disabled one keeps not-allowed",
      about: "prop theme.cursorType",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { props: { theme: { cursorType: "default" } } },
      },
      assert: ({ root, update }) => {
        expect(computed(root, "cursor"), "themed").toBe("default");
        update({ disabled: true });
        expect(computed(root, "cursor"), "disabled").toBe("not-allowed");
      },
      status: "holds",
    },
    {
      says: "a theme's disabledOpacity is the opacity of a disabled Button and TextInput, 0 included, one that is no number leaves the 0.5, and a Button that is not disabled stays opaque",
      about: "prop theme.disabledOpacity",
      fixture: fixture("OsechiProvider", { theme: { disabledOpacity: 0.3 } }, [
        fixture("Button", {}, "Save"),
        fixture("Button", { disabled: true }, "Sold out"),
        fixture("TextInput", { disabled: true, "aria-label": "Dish" }),
      ]),
      assert: ({ container, update }) => {
        const opacities = () =>
          [...container.querySelectorAll("button, input")].map((each) => computed(each, "opacity"));
        expect(opacities(), "0.3").toEqual(["1", "0.3", "0.3"]);
        update({ theme: { disabledOpacity: 0 } });
        expect(opacities(), "0").toEqual(["1", "0", "0"]);
        update({ theme: { disabledOpacity: "faint" } });
        expect(opacities(), "no number").toEqual(["1", "0.5", "0.5"]);
      },
      status: "holds",
    },
    {
      says: "a theme's focusRing of always draws the ring of a Button that a pointer focused, never draws none at the keyboard's focus, and auto draws it at the keyboard's alone",
      about: "prop theme.focusRing",
      fixture: fixture("OsechiProvider", { theme: { focusRing: "always" } }, [
        fixture("Button", {}, "Save"),
      ]),
      assert: ({ container, update }) => {
        const button = container.querySelector("button") ?? container;
        const ring = () => computed(button, "outline-style");
        button.focus({ focusVisible: false });
        expect(ring(), "always, a press").toBe("solid");
        update({ theme: { focusRing: "auto" } });
        expect(ring(), "auto, a press").toBe("none");
        button.blur();
        button.focus({ focusVisible: true });
        expect(ring(), "auto, the keyboard").toBe("solid");
        update({ theme: { focusRing: "never" } });
        expect(ring(), "never, the keyboard").toBe("none");
      },
      status: "holds",
    },
    {
      says: "an Avatar of a group that a pointer focused lies over the next one where a theme draws its ring then, by focusRing or by focusClassName",
      about: "prop theme.focusRing",
      fixture: fixture("OsechiProvider", { theme: { focusRing: "always" } }, [
        fixture("Avatar.Group", {}, [
          unbuilt("Avatar", { component: "button" }, "+5"),
          fixture("Avatar", {}, "+6"),
        ]),
      ]),
      assert: ({ container, update }) => {
        const button = container.querySelector("button") ?? container;
        button.focus({ focusVisible: false });
        expect(computed(button, "z-index"), "focusRing always").toBe("1");
        update({ theme: { focusClassName: "own-focus" } });
        expect(computed(button, "z-index"), "focusClassName").toBe("1");
        update({ theme: {} });
        expect(computed(button, "z-index"), "no ring").toBe("auto");
      },
      status: "holds",
    },
    {
      says: "a Radio follows a theme's focusRing and focusClassName, and keeps the line of its error under each",
      about: "prop theme.focusRing",
      fixture: fixture("OsechiProvider", { theme: { focusRing: "always" } }, [
        fixture("Radio", { "aria-label": "Tokyo" }),
        fixture("Radio", { "aria-label": "Osaka", error: true }),
      ]),
      assert: ({ container, update }) => {
        const [plain = container, wrong = container] = container.querySelectorAll("input");
        const lines = (focusVisible: boolean) =>
          [plain, wrong].flatMap((radio) => {
            const atRest = computed(radio, "outline-width");
            radio.focus({ focusVisible });
            const focused = computed(radio, "outline-width");
            radio.blur();
            return [atRest, focused];
          });
        expect(lines(false), "always, a press").toEqual(["0px", "2px", "1px", "2px"]);
        update({ theme: {} });
        expect(lines(true), "auto, the keyboard").toEqual(["0px", "2px", "1px", "2px"]);
        update({ theme: { focusRing: "never" } });
        expect(lines(true), "never").toEqual(["0px", "0px", "1px", "1px"]);
        update({ theme: { focusClassName: "own-focus" } });
        expect(lines(true), "the app's own class").toEqual(["0px", "0px", "1px", "1px"]);
        expect(plain.classList.contains("own-focus"), "the class").toBe(true);
      },
      status: "holds",
    },
    {
      says: "a chosen card with the focus shows one line: the ring of a theme's focusRing, or its own where the theme draws none",
      about: "prop theme.focusRing",
      fixture: fixture("OsechiProvider", { theme: {} }, [
        fixture("CheckboxCard", { checked: true, style: { transition: "none" } }, "Bus"),
        fixture("RadioCard", { checked: true, style: { transition: "none" } }, "Train"),
      ]),
      assert: ({ container, update }) => {
        const lines = (focusVisible: boolean) =>
          [...container.querySelectorAll("button")].map((card) => {
            const chosen = computed(card, "border-top-color");
            card.focus({ focusVisible });
            const own = computed(card, "border-top-color") === chosen;
            const ring = computed(card, "outline-style") === "solid";
            card.blur();
            return { own, ring };
          });
        const own = { own: true, ring: false };
        const ring = { own: false, ring: true };
        expect(lines(true), "auto, the keyboard").toEqual([ring, ring]);
        update({ theme: { focusRing: "always" } });
        expect(lines(false), "always, a press").toEqual([ring, ring]);
        update({ theme: { focusRing: "never" } });
        expect(lines(true), "never").toEqual([own, own]);
        update({ theme: { focusClassName: "own-focus" } });
        expect(lines(true), "the app's own class").toEqual([own, own]);
        for (const card of container.querySelectorAll("button")) {
          expect(computed(card, "outline-offset"), "nothing of the ring is left").toBe("0px");
        }
      },
      status: "holds",
    },
    {
      says: "the row of a node in Tree follows a theme's focusRing and focusClassName while the node has the focus",
      about: "prop theme.focusRing",
      fixture: fixture("OsechiProvider", { theme: { focusRing: "always" } }, [
        fixture("Tree", { data: [{ value: "a", label: "A" }], "aria-label": "Files" }),
      ]),
      assert: ({ container, update }) => {
        const node = container.querySelector<HTMLElement>('[role="treeitem"]') ?? container;
        const row = node.firstElementChild ?? node;
        const ring = (focusVisible: boolean) => {
          node.blur();
          node.focus({ focusVisible });
          return computed(row, "outline-style");
        };
        expect(ring(false), "always, a press").toBe("solid");
        update({ theme: { focusRing: "auto" } });
        expect([ring(false), ring(true)], "auto, a press and the keyboard").toEqual([
          "none",
          "solid",
        ]);
        update({ theme: { focusRing: "never" } });
        expect(ring(true), "never, the keyboard").toBe("none");
        update({ theme: { focusClassName: "own-focus" } });
        expect([ring(true), row.classList.contains("own-focus")], "the app's own class").toEqual([
          "none",
          true,
        ]);
      },
      status: "holds",
    },
    {
      says: "a theme's focusClassName is on each part that takes focus in place of the ring, and on no field for text",
      about: "prop theme.focusClassName",
      fixture: fixture("OsechiProvider", { theme: { focusClassName: "own-focus" } }, [
        fixture("Button", {}, "Save"),
        fixture("Input", { "aria-label": "Name" }),
        fixture("Text", { unstyled: true }, "Plain"),
      ]),
      assert: ({ container, update }) => {
        const marked = () =>
          [...container.querySelectorAll(".own-focus")].map((element) => element.localName);
        const button = container.querySelector("button") ?? container;
        expect(marked()).toEqual(["button"]);
        expect(computed(button, "outline-width"), "the ring's width").not.toBe("2px");
        update({ theme: { focusClassName: "" } });
        expect(marked()).toEqual([]);
        expect(computed(button, "outline-width"), "the ring's width").toBe("2px");
      },
      status: "holds",
    },
    {
      says: "a theme's activeClassName is on a Button, a Burger, a Day and an Avatar, a Badge, a BackgroundImage, a Card, a ColorSwatch or a Paper that is a link or a button in place of the movement of a press, and on no disabled, loading or static one, and an empty one leaves the movement out",
      about: "prop theme.activeClassName",
      fixture: fixture("OsechiProvider", { theme: { activeClassName: "own-active" } }, [
        fixture("Button", {}, "Save"),
        fixture("Button", { disabled: true }, "Off"),
        fixture("Button", { loading: true }, "Busy"),
        fixture("Button", { unstyled: true }, "Plain"),
        fixture("Burger", {}, "Menu"),
        fixture("Burger", { disabled: true }, "No menu"),
        fixture("Day", { date: "2022-02-03" }),
        fixture("Day", { date: "2022-02-03", disabled: true }),
        fixture("Day", { date: "2022-02-03", static: true }),
        unbuilt("Avatar", { component: "button" }, "+5"),
        unbuilt("Avatar", { component: "button", disabled: true }, "+6"),
        fixture("Avatar", {}, "+7"),
        unbuilt("Avatar", { component: "span" }, "+8"),
        unbuilt("Avatar", { component: "a" }, "+9"),
        unbuilt("Avatar", { component: "a", href: "#test-link" }, "+10"),
        unbuilt("Avatar", { component: "a", href: "#test-link", "aria-disabled": "true" }, "+11"),
        unbuilt("Avatar", { component: "a", attributes: { root: { href: "#test-link" } } }, "+12"),
        unbuilt(
          "Avatar",
          { component: "button", attributes: { root: { "aria-disabled": "true" } } },
          "+13",
        ),
        ...pressableSurfaces.flatMap((name) => [
          unbuilt(name, { component: "button" }, name),
          unbuilt(name, { component: "button", disabled: true }, `${name} off`),
          unbuilt(name, { component: "a", href: "#test-link" }, `${name} link`),
          unbuilt(name, {}, `${name} still`),
        ]),
      ]),
      assert: ({ container, update }) => {
        const button = container.querySelector("button") ?? container;
        const plain = button.className;
        const pressed = [...container.querySelectorAll(".own-active")];
        expect(pressed.map((element) => element.textContent)).toEqual([
          "Save",
          "Menu",
          "3",
          "+5",
          "+10",
          "+12",
          ...pressableSurfaces.flatMap((name) => [name, `${name} link`]),
        ]);
        expect(button.classList.contains("own-active")).toBe(true);
        update({ theme: { activeClassName: "" } });
        expect(container.querySelectorAll(".own-active").length).toBe(0);
        const without = button.classList.length;
        update({ theme: {} });
        expect(button.classList.length, "the movement's class").toBeGreaterThan(without);
        expect(plain).not.toBe(button.className);
      },
      status: "holds",
    },
    {
      says: "a theme's other reaches the function forms of style with the theme, a null in it included",
      about: "prop theme.other",
      fixture: {
        ...fixture(
          "Box",
          {
            style: (theme: { readonly other?: object | null }) => ({
              "--spec-hero": String(Reflect.get(Object(theme.other), "heroHeight")),
              "--spec-banner": String(Reflect.get(Object(theme.other), "banner")),
            }),
          },
          "Content",
        ),
        provider: { props: { theme: { other: { heroHeight: "32rem", banner: null } } } },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-hero"), "other.heroHeight").toBe("32rem");
        expect(computed(root, "--spec-banner"), "other.banner").toBe("null");
      },
      status: "holds",
    },
    {
      says: "a theme's fontSmoothing smooths a part of the library and the text in it, false gives it the browser's own, and one not given leaves it the page's",
      about: "prop theme.fontSmoothing",
      fixture: fixture("OsechiProvider", { theme: { fontSmoothing: true } }, [
        fixture("Box", { "data-smoothed": "" }, "Content"),
      ]),
      assert: ({ container, update }) => {
        const part = container.querySelector("[data-smoothed]") ?? container;
        const smoothing = () =>
          [
            ["-webkit-font-smoothing", "antialiased"],
            ["-moz-osx-font-smoothing", "grayscale"],
          ]
            .filter(([property, value]) => CSS.supports(property, value))
            .map(([property, value]) => [computed(part, property), value]);
        const page = () => computed(document.body, "-webkit-font-smoothing");
        const pageBefore = page();
        for (const [shown, smoothed] of smoothing()) expect(shown, "true").toBe(smoothed);
        update({ theme: { fontSmoothing: false } });
        for (const [shown] of smoothing()) expect(shown, "false").toBe("auto");
        container.style.setProperty("-webkit-font-smoothing", "antialiased");
        container.style.setProperty("-moz-osx-font-smoothing", "grayscale");
        update({ theme: {} });
        for (const [shown, smoothed] of smoothing()) expect(shown, "not given").toBe(smoothed);
        expect(page(), "the page's own text").toBe(pageBefore);
      },
      status: "holds",
    },
    {
      says: "a theme's defaultRadius given a number of pixels is the radius of a Button given that number",
      about: "prop theme.defaultRadius",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { props: { theme: { defaultRadius: 12 } } },
      },
      assert: ({ root, update }) => {
        const themed = radiusOf(root);
        update({ radius: 12 });
        expect(radiusOf(root), "defaultRadius of a number").toBe(themed);
      },
      status: "holds",
    },
    {
      says: "a theme's defaultRadius given a CSS length is the radius of a Button given that length",
      about: "prop theme.defaultRadius",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { props: { theme: { defaultRadius: "3px" } } },
      },
      assert: ({ root, update }) => {
        const themed = radiusOf(root);
        update({ radius: "3px" });
        expect(radiusOf(root), "defaultRadius of a length").toBe(themed);
      },
      status: "holds",
    },
    {
      says: "a radius given to a Button wins over the theme's defaultRadius, which a Button given none takes",
      about: "prop theme.defaultRadius",
      fixture: {
        ...fixture("Button", { radius: "xl" }, "Save"),
        provider: { props: { theme: { defaultRadius: "xs" } } },
      },
      assert: ({ root, update }) => {
        const given = radiusOf(root);
        update({ radius: undefined });
        const themed = radiusOf(root);
        update({ radius: "xs" });
        expect(themed, "defaultRadius under the given radius").toBe(radiusOf(root));
        expect(given, "the given radius").not.toBe(themed);
      },
      status: "holds",
    },
    {
      says: "a theme's defaultRadius that would leave its declaration writes nothing: a Button keeps its own radius",
      about: "prop theme.defaultRadius",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { props: { theme: { defaultRadius: "1rem;color:red" } } },
      },
      assert: ({ root, update }) => {
        const kept = radiusOf(root);
        update({ radius: "3xl" });
        expect(radiusOf(root), "the Button's own radius").toBe(kept);
      },
      status: "holds",
    },
    {
      says: "classes and styles given functions receive the theme the provider is given",
      about: "prop theme",
      fixture: themedBox({
        classes: (theme: Theme) => ({ root: `from-${theme.primaryColor ?? ""}` }),
        styles: (theme: Theme) => ({ root: { "--from-styles": theme.primaryColor } }),
      }),
      assert: ({ root }) => {
        expect(root.classList.contains("from-grape"), "classes of the theme").toBe(true);
        expect(variableOf(root, "--from-styles"), "styles of the theme").toBe("grape");
      },
      status: "holds",
    },
    {
      says: "vars receives the theme the provider is given",
      about: "prop theme",
      fixture: themedBox({
        vars: (theme: Theme) => ({ root: { "--from-vars": theme.primaryColor } }),
      }),
      assert: ({ root }) => {
        expect(variableOf(root, "--from-vars"), "vars of the theme").toBe("grape");
      },
      status: "holds",
    },
    {
      says: "style given a function receives the theme the provider is given",
      about: "prop theme",
      fixture: themedBox({
        style: (theme: Theme) => ({ "--from-style": theme.primaryColor }),
      }),
      assert: ({ root }) => {
        expect(variableOf(root, "--from-style"), "style of the theme").toBe("grape");
      },
      status: "holds",
    },
    {
      says: "a theme's defaultProps win over the component's own default: variant light from the theme makes a Button light",
      about: "prop theme.components",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: {
          props: { theme: { components: { Button: { defaultProps: { variant: "light" } } } } },
        },
      },
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "the theme's default").toBe("light");
      },
      status: "holds",
    },
    {
      says: "withProps wins over a theme's defaultProps, the caller's prop wins over withProps, and a prop the caller gives undefined falls back to withProps",
      about: "prop theme.components",
      fixture: {
        ...fixture("Button", {}, "Save"),
        withProps: { variant: "outline" },
        provider: {
          props: { theme: { components: { Button: { defaultProps: { variant: "light" } } } } },
        },
      },
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-variant"), "withProps over the theme").toBe("outline");
        update({ variant: "subtle" });
        expect(root.getAttribute("data-variant"), "the caller's over withProps").toBe("subtle");
        update({ variant: undefined });
        expect(root.getAttribute("data-variant"), "undefined falls back to withProps").toBe(
          "outline",
        );
      },
      status: "holds",
    },
    {
      says: "a theme's classes given a function receive the theme and the component's props, its own defaults filled",
      about: "prop theme.components",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: {
          props: {
            theme: {
              primaryColor: "grape",
              components: {
                Button: {
                  classes: (theme: Theme, props: Readonly<Record<string, unknown>>) => ({
                    root: `${theme.primaryColor ?? ""}-${String(props.variant)}`,
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.classList.contains("grape-filled"), "the theme's function class").toBe(true);
      },
      status: "holds",
    },
  ],
};
