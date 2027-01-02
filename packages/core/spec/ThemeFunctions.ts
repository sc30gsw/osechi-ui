import { expect } from "vite-plus/test";
import { computed, fixture, functionEntry } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["useTheme", "mergeThemes", "defaultTheme", "rem", "em", "px"],
} as const satisfies Reference;

type Theme = Readonly<Record<string, unknown>>;

type DefaultTheme = {
  readonly [Key in "spacing" | "radius" | "fontSizes" | "lineHeights" | "shadows"]: Readonly<
    Record<string, string>
  >;
} & {
  readonly fontFamily: string;
  readonly fontFamilyMonospace: string;
  readonly fontWeights: { readonly medium: string };
  readonly headings: {
    readonly fontFamily: string;
    readonly fontWeight: string;
    readonly textWrap: "wrap";
  };
};

type ThemeFunctions = {
  readonly useTheme: () => () => Theme;
  readonly mergeThemes: (...themes: readonly (Theme | undefined)[]) => DefaultTheme;
  readonly defaultTheme: DefaultTheme;
  readonly rem: (value: number | string) => string;
  readonly em: (value: number | string) => string;
  readonly px: (value: number | string) => number;
};

const libraryOf = ({ exports }: Rendered) => exports as unknown as ThemeFunctions;

export const themeFunctionsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "ThemeFunctions.useTheme.merged",
      says: "useTheme gives the theme of the nearest provider merged with those around it, and only what they give",
      about: "export useTheme",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: { props: { theme: { primaryColor: "red", other: { heroHeight: "20rem" } } } },
      },
      assert: (rendered) => {
        const theme = rendered.inside(() => libraryOf(rendered).useTheme());
        expect(theme()).toEqual({ primaryColor: "red", other: { heroHeight: "20rem" } });
      },
      status: "holds",
    },
    functionEntry({
      id: "ThemeFunctions.useTheme.no-provider",
      says: "useTheme gives an empty theme outside a provider",
      about: "export useTheme",
      assert: (rendered) => {
        expect(rendered.inside(() => libraryOf(rendered).useTheme())()).toEqual({});
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.order",
      says: "mergeThemes puts each theme over the ones before it, one key of a scale at a time, and changes none of them",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { mergeThemes } = libraryOf(rendered);
        const first = { primaryColor: "red", spacing: { sm: "1rem", md: "2rem" } } as const;
        const second = { spacing: { md: "3rem", huge: "9rem" }, cursorType: "default" } as const;
        const before = structuredClone([first, second]);
        expect(mergeThemes(first, undefined, second)).toEqual({
          primaryColor: "red",
          spacing: { sm: "1rem", md: "3rem", huge: "9rem" },
          cursorType: "default",
        });
        expect([first, second]).toEqual(before);
        expect(mergeThemes()).toEqual({});
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.headings",
      says: "mergeThemes gives the headings the fontFamily of a later theme, unless that theme gives them their own",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { defaultTheme, mergeThemes } = libraryOf(rendered);
        const family = (...themes: Theme[]) =>
          mergeThemes(defaultTheme, ...themes).headings.fontFamily;
        expect(family({ fontFamily: "Georgia" })).toBe("Georgia");
        expect(family({ fontFamily: "Georgia", headings: { fontFamily: "Arial" } })).toBe("Arial");
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.heading-sizes",
      says: "mergeThemes merges the sizes of the headings one by one, and a later fontSizes or lineHeights of a heading's name takes the place of an earlier size of it",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { mergeThemes } = libraryOf(rendered);
        const first = {
          headings: {
            sizes: { h1: { fontSize: "4rem", lineHeight: "1" }, h2: { fontSize: "3rem" } },
          },
        };
        const second = {
          fontSizes: { h1: "2rem" },
          headings: { sizes: { h2: { lineHeight: "2" } } },
        };
        expect(mergeThemes(first, second)).toEqual({
          fontSizes: { h1: "2rem" },
          headings: {
            sizes: { h1: { lineHeight: "1" }, h2: { fontSize: "3rem", lineHeight: "2" } },
          },
        });
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.unusable",
      says: "mergeThemes leaves out a scale, a font, a weight, a white, a radius, a threshold, a focus ring, a switch, a class, a component's entry and a gradient's stop that the library refuses",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { mergeThemes } = libraryOf(rendered);
        const first = {
          components: { Button: { defaultProps: { size: "lg" } } },
          scale: 2,
          spacing: { md: "5px" },
          fontFamily: "Arial",
          fontWeights: { medium: "500" },
          white: "#fafafa",
          defaultRadius: "md",
          luminanceThreshold: 0.5,
          focusRing: "always",
          fontSmoothing: true,
          autoContrast: false,
          defaultGradient: { from: "red", to: "lime", deg: 90 },
        };
        const second = {
          scale: 0,
          fontFamily: "a;b",
          fontWeights: { medium: "5;x" },
          white: "a;b",
          defaultRadius: "a;b",
          luminanceThreshold: Number.NaN,
          focusRing: "bogus",
          fontSmoothing: "bogus",
          autoContrast: "bogus",
          defaultGradient: { from: "a;b", to: 5, deg: Number.NaN },
        };
        const third = {
          components: { Button: 5 },
          spacing: 5,
          fontWeights: "bold",
          focusClassName: 5,
          colors: "bogus",
          defaultGradient: "red",
        };
        expect(mergeThemes(first, second, third)).toEqual({
          ...first,
          headings: { fontFamily: "Arial" },
        });
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.shade",
      says: "mergeThemes lets a later primaryShade of one number take the place of one for each scheme, and the other way round",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { mergeThemes } = libraryOf(rendered);
        const [one, each] = [{ primaryShade: 7 }, { primaryShade: { light: 3, dark: 4 } }];
        expect(mergeThemes(each, one)).toEqual(one);
        expect(mergeThemes(one, each)).toEqual(each);
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.surfaces",
      says: "mergeThemes keeps each surface of a colour scheme that a later theme does not give",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { mergeThemes } = libraryOf(rendered);
        const first = {
          surfaces: { light: { page: "#eee", panel: "#fff" }, dark: { page: "#111" } },
        };
        expect(mergeThemes(first, { surfaces: { light: { panel: "#fafafa" } } })).toEqual({
          surfaces: { light: { page: "#eee", panel: "#fafafa" }, dark: { page: "#111" } },
        });
      },
    }),
    functionEntry({
      id: "ThemeFunctions.mergeThemes.laterPalette",
      says: "mergeThemes keeps a primary colour and a gradient's stop that name a palette a later theme gives",
      about: "export mergeThemes",
      assert: (rendered) => {
        const { mergeThemes } = libraryOf(rendered);
        const defaultGradient = { from: "brand", to: "lime", deg: 90 };
        const colors = { brand: Array.from({ length: 10 }, () => "#fa8072") };
        const first = { primaryColor: "brand", defaultGradient };
        expect(mergeThemes(first, { colors })).toEqual({ ...first, colors });
        expect(mergeThemes(first, { colors }, { primaryColor: "bogus" })).toEqual({
          ...first,
          colors,
        });
      },
    }),
    {
      id: "ThemeFunctions.defaultTheme.given",
      says: "a provider given defaultTheme draws what one given no theme draws, and writes no style for the breakpoints",
      about: "export defaultTheme",
      fixture: fixture("Button", { size: "lg" }, "Save"),
      assert: (rendered) => {
        const { defaultTheme } = libraryOf(rendered);
        rendered.beside(
          fixture("OsechiProvider", { theme: defaultTheme, cssVariablesSelector: "body" }, [
            fixture("Button", { size: "lg" }, "Save"),
          ]),
        );
        const [first, second] = document.querySelectorAll("button");
        const lookOf = (element: Element) =>
          ["height", "font-size", "font-family", "font-weight", "border-radius", "cursor"].map(
            (property) => computed(element, property),
          );
        if (first === undefined || second === undefined)
          throw new Error("There are not two buttons.");
        expect(lookOf(second)).toEqual(lookOf(first));
        expect(document.querySelector('[data-osechi-rules="breakpoints"]')).toBeNull();
      },
      status: "holds",
    },
    {
      id: "ThemeFunctions.rem.scaled",
      says: "rem gives pixels as a length that the theme's scale multiplies, and each length of a list",
      about: "export rem",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: { props: { theme: { scale: 2 } } },
      },
      assert: (rendered) => {
        const { rem } = libraryOf(rendered);
        rendered.root.style.padding = rem("4px 8px");
        rendered.root.style.minHeight = rem(20);
        expect(computed(rendered.root, "padding")).toBe("8px 16px");
        expect(computed(rendered.root, "min-height")).toBe("40px");
      },
      status: "holds",
    },
    functionEntry({
      id: "ThemeFunctions.em.media",
      says: "em gives pixels as a width that a media query takes",
      about: "export em",
      assert: async (rendered) => {
        const query = `(min-width: ${libraryOf(rendered).em(500)})`;
        await rendered.atWidth(500, () => {
          expect(matchMedia(query).matches).toBe(true);
        });
        await rendered.atWidth(499, () => {
          expect(matchMedia(query).matches).toBe(false);
        });
      },
    }),
    functionEntry({
      id: "ThemeFunctions.px.default-sizes",
      says: "px gives the pixels of a length of defaultTheme, of rem and of em, and NaN for a percentage",
      about: "export px",
      assert: (rendered) => {
        const { defaultTheme, em, px, rem } = libraryOf(rendered);
        rendered.root.style.width = defaultTheme.spacing["md"] ?? "";
        expect(`${px(defaultTheme.spacing["md"] ?? "")}px`).toBe(computed(rendered.root, "width"));
        expect([px(rem(20)), px(em(20))]).toEqual([20, 20]);
        expect(px("50%")).toBeNaN();
      },
    }),
  ],
};
