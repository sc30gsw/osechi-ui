import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Reference } from "#/spec/format.ts";

const reference = {
  props: [
    "color",
    "radius",
    "theme",
    "theme.primaryShade",
    "theme.defaultRadius",
    "theme.components",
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
      status: { until: "foundations 10", fails: "orange differs from yellow: expected" },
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
        provider: { unbuilt: { theme: { primaryShade: { light: 8, dark: 8 } } } },
      },
      assert: ({ root, update }) => {
        const themed = getComputedStyle(root).backgroundColor;
        update({ color: "blue.8" });
        expect(getComputedStyle(root).backgroundColor, "primaryShade picks the filled shade").toBe(
          themed,
        );
      },
      status: { until: "foundations 13", fails: "primaryShade picks the filled shade: expected" },
    },
    {
      says: "a theme's defaultRadius of xs is the radius of a Button given none",
      about: "prop theme.defaultRadius",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: { unbuilt: { theme: { defaultRadius: "xs" } } },
      },
      assert: ({ root, update }) => {
        const themed = radiusOf(root);
        update({ radius: "xs" });
        expect(radiusOf(root), "defaultRadius").toBe(themed);
      },
      status: { until: "foundations 14", fails: "defaultRadius: expected" },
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
          unbuilt: { theme: { components: { Button: { defaultProps: { variant: "light" } } } } },
        },
      },
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "the theme's default").toBe("light");
      },
      status: {
        until: "foundations 8",
        fails: "the theme's default: expected 'filled' to be 'light'",
      },
    },
    {
      says: "withProps wins over a theme's defaultProps, the caller's prop wins over withProps, and a prop the caller gives undefined falls back to withProps",
      about: "prop theme.components",
      fixture: {
        ...fixture("Button", {}, "Save"),
        withProps: { variant: "outline" },
        provider: {
          unbuilt: { theme: { components: { Button: { defaultProps: { variant: "light" } } } } },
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
      status: { until: "foundations 9", fails: { export: "Button.withProps" } },
    },
    {
      says: "a theme's classes given a function receive the theme and the component's props, its own defaults filled",
      about: "prop theme.components",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: {
          unbuilt: {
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
      status: {
        until: "foundations 8",
        fails: "the theme's function class: expected false to be true",
      },
    },
    {
      says: "the library exports Transition",
      about: "export Transition",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.Transition, "Transition").toBe("function");
      },
      status: { until: "step 4", fails: "Transition: expected 'undefined' to be 'function'" },
    },
  ],
};
