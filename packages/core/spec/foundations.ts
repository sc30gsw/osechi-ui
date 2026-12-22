import { expect } from "vite-plus/test";
import {
  backgroundOf,
  brandShades,
  fixture,
  givesBackItsEntry,
  testColours,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type Fixture,
  type FunctionSpec,
  type Props,
  type Reference,
  styledChild,
} from "#/spec/format.ts";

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
  ],
  parts: [],
  variables: [],
  exports: ["Transition"],
} as const satisfies Reference;

function radiusOf(element: HTMLElement): string {
  return getComputedStyle(element).borderTopLeftRadius;
}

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

const hiddenTransition = (props: { keepMounted?: boolean } = {}) =>
  fixture("Transition", { mounted: false, ...props }, styledChild);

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
      says: 'the variant table paints variant="white" on the background the default variant paints, in the text colour the outline variant draws',
      about: "prop color",
      fixture: fixture("Button", { variant: "white", color: "red" }, "Save"),
      assert: ({ root, update }) => {
        const background = backgroundOf(root);
        const text = getComputedStyle(root).color;
        update({ variant: "default" });
        expect(backgroundOf(root), "the white background is the default's").toBe(background);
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
    {
      says: "the library exports Transition",
      about: "export Transition",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.Transition, "Transition").toBe("function");
      },
      status: "holds",
    },
    {
      says: "a Transition given mounted renders its child, shown",
      about: "export Transition",
      fixture: fixture("Transition", { mounted: true }, styledChild),
      assert: ({ root }) => {
        expect(root.textContent, "the child").toBe("Content");
        expect(root.checkVisibility(), "shown").toBe(true);
      },
      status: "holds",
    },
    {
      says: "a Transition given mounted={false} renders nothing",
      about: "export Transition",
      fixture: fixture("Box", {}, [fixture("Transition", { mounted: false }, styledChild)]),
      assert: ({ root }) => {
        expect(root.childElementCount, "the child").toBe(0);
      },
      status: "holds",
    },
    {
      says: "a Transition given mounted={false} and keepMounted keeps its child in the document, hidden",
      about: "export Transition",
      fixture: fixture("Transition", { mounted: false, keepMounted: true }, styledChild),
      assert: ({ root }) => {
        expect(root.textContent, "the child").toBe("Content");
        expect(root.checkVisibility(), "shown").toBe(false);
      },
      status: "holds",
    },
    {
      says: "a transition the table does not name gives the child no style and throws nothing",
      about: "export Transition",
      fixture: unbuilt("Transition", { mounted: true, transition: "spin" }, styledChild),
      assert: ({ root }) => {
        expect(root.style.length, "the child's declarations").toBe(0);
        expect(root.checkVisibility(), "shown").toBe(true);
      },
      status: "holds",
    },
    {
      id: "foundations.transition.extend-with-props",
      says: "Transition.extend gives back the entry it is given, and Transition.withProps gives a Transition whose unset props are the ones it fixes, the caller's winning",
      about: "export Transition",
      fixture: fixture("Box", {}),
      assert: ({ beside, container, exports }) => {
        givesBackItsEntry(exports, "Transition");
        const withProps = { keepMounted: true };
        beside({ ...hiddenTransition(), withProps });
        expect(container.textContent, "with the fixed keepMounted").toBe("Content");
        beside({ ...hiddenTransition({ keepMounted: false }), withProps });
        expect(container.textContent, "with the caller's keepMounted beside it").toBe("Content");
      },
      status: "holds",
      decision: "Q505",
    },
    {
      id: "foundations.transition.theme-defaults",
      says: "a theme's defaultProps of Transition fill the props a Transition is given none of, and its own win",
      about: "export Transition",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const components = { Transition: { defaultProps: { keepMounted: true } } };
        const provider = { props: { theme: { components } } };
        beside({ ...hiddenTransition(), provider });
        expect(container.textContent, "with the theme's keepMounted").toBe("Content");
        beside({ ...hiddenTransition({ keepMounted: false }), provider });
        expect(container.textContent, "with the caller's keepMounted beside it").toBe("Content");
      },
      status: "holds",
      decision: "Q505",
    },
  ],
};
